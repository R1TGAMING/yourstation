import { cached } from "@/lib/cache";

const API_BASE = "https://vidstorm.to";
const SUB_BASE = "https://sub.vdrk.site";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const REQUEST_TIMEOUT = 15000;
const REQUEST_CACHE_TTL = 5 * 60 * 1000;

// Stream URLs are returned AES-GCM encrypted: base64url(iv(12) + ciphertext).
// The key is a fixed 32-byte value hidden in the player bundle as a base64
// blob XOR'd with 60 then hex-encoded.
const KEY_BLOB =
  "C1oPWQVfDl0EXglYDVoIWQpdBV8PXgtYDlkJWgRdDV8IXgpYBVkOWgldBF8NXghYC1kFWg5dCV8EXg1YCFkLWg==";
const KEY_XOR = 60;

export type VidstormStream = {
  /** Source key from the API (element name, e.g. "Carbon"). */
  id: string;
  /** Decoded URL of the m3u8 playlist. */
  url: string;
  language: string;
  /** Playlist kind, e.g. "hls". */
  type: string;
  /** Height in pixels when known (e.g. 720). */
  height: number | null;
};

export type VidstormSubtitle = {
  /** Label as returned by the subtitle API, e.g. "Indonesian2". */
  label: string;
  /** Language bucket used by our UI: "id" or "en". */
  lang: "id" | "en";
  /** Direct VTT URL (proxied by our caption endpoint). */
  url: string;
};

export type VidstormPlayData = {
  streams: VidstormStream[];
  subtitles: VidstormSubtitle[];
};

function keyBytes(): Uint8Array<ArrayBuffer> {
  const raw = Uint8Array.from(atob(KEY_BLOB), (c) => c.charCodeAt(0));
  let hex = "";
  for (const byte of raw) hex += String.fromCharCode(byte ^ KEY_XOR);
  const out = new Uint8Array(new ArrayBuffer(hex.length >> 1));
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.substr(i << 1, 2), 16);
  }
  return out;
}

async function importKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    keyBytes(),
    { name: "AES-GCM" },
    false,
    ["decrypt"],
  );
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function decodeUrl(value: string): Promise<string> {
  if (!value) return "";
  if (/^(https?:|blob:|data:|\/\/)/i.test(value)) return value;
  try {
    const bytes = base64UrlToBytes(value);
    if (bytes.length < 29) return value;
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.subarray(0, 12), tagLength: 128 },
      await importKey(),
      bytes.subarray(12),
    );
    return new TextDecoder().decode(plaintext);
  } catch {
    return "";
  }
}

async function request(url: string, headers: Record<string, string> = {}) {
  // Plain fetch works from the Cloudflare Worker for these hosts (socketFetch
  // cannot connect to vidstorm.to). Revisit if vidstorm ever starts blocking
  // Cloudflare egress.
  return fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Referer: `${API_BASE}/`,
      Origin: API_BASE,
      ...headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });
}

/** Standard HLS height ladder we recognise in playlist paths. */
const KNOWN_HEIGHTS = new Set([
  240, 360, 480, 540, 576, 720, 1080, 1440, 2160,
]);

/** Determine the height of a decoded playlist, when it is a master playlist. */
async function probeHeight(url: string): Promise<number | null> {
  try {
    const res = await request(url);
    if (res.ok) {
      const text = await res.text();
      const match = text.match(/RESOLUTION=\d+x(\d+)/);
      if (match) {
        const height = Number.parseInt(match[1], 10);
        if (KNOWN_HEIGHTS.has(height)) return height;
      }
    }
  } catch {
    // fall through to the path heuristic
  }
  // Paths such as /hls_mps/.../720/index_287.m3u8 carry the height directly,
  // but only the segment right before `index_` (year folders like /2024/ are
  // not heights).
  const pathMatch = url.match(/\/(\d{3,4})\/index_\d+\.m3u8/);
  if (pathMatch) {
    const height = Number.parseInt(pathMatch[1], 10);
    if (KNOWN_HEIGHTS.has(height)) return height;
  }
  return null;
}

function youtubeOrUnknown(language: string): string {
  return language?.trim() || "Unknown";
}

async function fetchStreams(
  tmdbId: string,
  season: number,
  episode: number,
): Promise<VidstormStream[]> {
  const url = `${API_BASE}/api/tv/${encodeURIComponent(tmdbId)}/${season}/${episode}`;
  const res = await request(url, { Referer: `${API_BASE}/tv/${tmdbId}/${season}/${episode}` });
  if (!res.ok) return [];
  const payload = (await res.json()) as Record<
    string,
    { url?: string; language?: string; type?: string }
  >;

  const decoded = await Promise.all(
    Object.entries(payload).map(async ([id, source]) => {
      if (!source?.url) return null;
      const decodedUrl = await decodeUrl(source.url);
      if (!decodedUrl) return null;
      return {
        id,
        url: decodedUrl,
        language: youtubeOrUnknown(source.language ?? ""),
        type: source.type ?? "hls",
      };
    }),
  );

  const streams = decoded.filter(
    (item): item is { id: string; url: string; language: string; type: string } =>
      item !== null,
  );

  const withHeights = await Promise.all(
    streams.map(async (item) => ({
      ...item,
      height: await probeHeight(item.url),
    })),
  );

  return withHeights;
}

async function fetchSubtitles(
  tmdbId: string,
  season: number,
  episode: number,
): Promise<VidstormSubtitle[]> {
  const url = `${SUB_BASE}/v1/tv/${encodeURIComponent(tmdbId)}/${season}/${episode}`;
  try {
    const res = await request(url, { Referer: `${API_BASE}/tv/${tmdbId}/${season}/${episode}` });
    if (!res.ok) return [];
    const list = (await res.json()) as { label?: string; file?: string }[];
    if (!Array.isArray(list)) return [];
    const pick = (pattern: RegExp, lang: "id" | "en") =>
      list
        .filter(
          (item) =>
            typeof item.file === "string" &&
            typeof item.label === "string" &&
            pattern.test(item.label),
        )
        .slice(0, 4)
        .map<VidstormSubtitle>((item) => ({
          label: item.label as string,
          lang,
          url: item.file as string,
        }));
    return [...pick(/^indone/i, "id"), ...pick(/^english/i, "en")];
  } catch {
    return [];
  }
}

function cacheKey(tmdbId: string, season: number, episode: number): string {
  return `vidstorm:${tmdbId}:${season}:${episode}`;
}

export async function fetchVidstormPlayData(
  tmdbId: string,
  season: number,
  episode: number,
): Promise<VidstormPlayData> {
  return cached(cacheKey(tmdbId, season, episode), REQUEST_CACHE_TTL, async () => {
    const [streams, subtitles] = await Promise.all([
      fetchStreams(tmdbId, season, episode),
      fetchSubtitles(tmdbId, season, episode),
    ]);
    return { streams, subtitles };
  });
}

export async function fetchVidstormPlayDataUncached(
  tmdbId: string,
  season: number,
  episode: number,
): Promise<VidstormPlayData> {
  const [streams, subtitles] = await Promise.all([
    fetchStreams(tmdbId, season, episode),
    fetchSubtitles(tmdbId, season, episode),
  ]);
  return { streams, subtitles };
}
