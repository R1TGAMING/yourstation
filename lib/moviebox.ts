import { cached } from "@/lib/cache";
import type { Film, FilmDetail, Episode } from "@/lib/film";
import { ProviderHttpError } from "@/lib/scraper";
import { isCloudflareWorker, socketFetch } from "@/lib/worker-socket";

const BASE_URL = "https://movieboxhd.net";
const HOST = "movieboxhd.net";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const MOVIEBOX_USER_AGENT = USER_AGENT;
const REQUEST_TIMEOUT = 15000;
const REQUEST_CACHE_TTL = 5 * 60 * 1000;
const TOKEN_TTL = 30 * 60 * 1000;
const PLAY_CACHE_TTL = 60 * 1000;
const SERIES_SUBJECT_TYPE = 2;

type MbCover = { url?: unknown } | string | null;

type MbDub = {
  subjectId?: unknown;
  detailPath?: unknown;
  lanName?: unknown;
  lanCode?: unknown;
  original?: unknown;
  type?: unknown;
};

type MbItem = {
  subjectId?: unknown;
  subjectType?: unknown;
  title?: unknown;
  description?: unknown;
  releaseDate?: unknown;
  duration?: unknown;
  genre?: unknown;
  cover?: MbCover;
  countryName?: unknown;
  imdbRatingValue?: unknown;
  imdbRatingCount?: unknown;
  detailPath?: unknown;
  isPornographic?: unknown;
  dubs?: MbDub[];
  updateInfo?: { maxEp?: unknown; maxSe?: unknown } | null;
};

type MbStar = {
  name?: unknown;
  character?: unknown;
  staffType?: unknown;
};

type MbSeason = {
  se?: unknown;
  maxEp?: unknown;
};

type MbPlayStream = {
  id?: unknown;
  format?: unknown;
  resolutions?: unknown;
  size?: unknown;
  duration?: unknown;
  url?: unknown;
};

type MbDashStream = {
  id?: unknown;
  url?: unknown;
  resolutions?: unknown;
  signCookie?: unknown;
  signHeaderKey?: unknown;
};

type MbPlayData = {
  streams?: MbPlayStream[];
  dash?: MbDashStream[];
};

type MbDownload = MbPlayStream & {
  resolution?: unknown;
  codecName?: unknown;
};

type MbDownloadData = {
  downloads?: MbDownload[];
};

type MbCaption = {
  id?: unknown;
  lan?: unknown;
  lanName?: unknown;
  url?: unknown;
};

export type MovieBoxStream = {
  id: string;
  format: string;
  resolution: string;
  url: string;
  source: "mp4" | "dash";
};

export type MovieBoxDash = {
  url: string;
  resolutions: string[];
  signHeaderKey: string;
  signCookie: string;
};

export type MovieBoxCaption = {
  lan: string;
  lanName: string;
  url: string;
};

export type MovieBoxSeriesStream = {
  subjectId: string;
  streamDetailPath: string;
  detail: FilmDetail;
  season: number;
  episode: number;
  streams: MovieBoxStream[];
  captions: { lan: string; lanName: string }[];
};

type PlayBundle = {
  streams: MovieBoxStream[];
  dash: MovieBoxDash | null;
  captionSource: { id: string; format: string } | null;
};

let tokenCache: { token: string; expiresAt: number } | null = null;
const playCache = new Map<
  string,
  { expiresAt: number; bundle: PlayBundle }
>();
const adultCache = new Map<string, { expiresAt: number; adult: boolean }>();
const ADULT_CACHE_TTL = 30 * 60 * 1000;
const ADULT_GENRE = /^(adult|erotic|hentai)$/i;

function baseHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    "User-Agent": USER_AGENT,
    "X-Client-Info": JSON.stringify({ timezone: "Asia/Jakarta" }),
    "X-Request-Lang": "en",
    "X-No-High-Risk-Restrict": "0",
    Origin: BASE_URL,
    Referer: `${BASE_URL}/`,
    ...extra,
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function toNumberOrNull(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseFloat(value)
        : Number.NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function toInteger(value: unknown, fallback = 0): number {
  const parsed = toNumberOrNull(value);
  return parsed === null ? fallback : Math.trunc(parsed);
}

function yearOf(value: unknown): number | null {
  const match = text(value).match(/^(\d{4})/);
  return match ? Number(match[1]) : null;
}

function posterOf(cover: MbCover | undefined): string {
  if (typeof cover === "string") return cover.trim();
  if (cover && typeof cover === "object") return text(cover.url);
  return "";
}

function genresOf(genre: unknown): string[] {
  return text(genre)
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

function seasonDuration(item: MbItem): string {
  const maxSe = toInteger(item.updateInfo?.maxSe);
  return maxSe > 0 ? `${maxSe} Season` : "";
}

function toFilm(raw: MbItem): Film | null {
  const detailPath = text(raw.detailPath);
  const title = text(raw.title);
  if (!detailPath || !title) return null;
  const rating = toNumberOrNull(raw.imdbRatingValue);
  return {
    title,
    slug: detailPath,
    url: `${BASE_URL}/movies/${encodeURIComponent(detailPath)}`,
    poster: posterOf(raw.cover),
    rating: rating === null ? null : Math.round(rating * 10) / 10,
    year: yearOf(raw.releaseDate),
    quality: "",
    duration: seasonDuration(raw),
    genres: genresOf(raw.genre),
  };
}

function toSeriesList(items: MbItem[] | undefined): Film[] {
  return (items ?? []).flatMap((item) => {
    if (toInteger(item.subjectType) !== SERIES_SUBJECT_TYPE) return [];
    const film = toFilm(item);
    return film ? [film] : [];
  });
}

function dedupeFilms(films: Film[]): Film[] {
  const seen = new Set<string>();
  return films.filter((film) => {
    if (seen.has(film.slug)) return false;
    seen.add(film.slug);
    return true;
  });
}

function hasAdultGenre(item: MbItem): boolean {
  return genresOf(item.genre).some((genre) => ADULT_GENRE.test(genre));
}

// List responses omit the adult flag for some titles, so check detail metadata.
async function isAdultDetail(detailPath: string): Promise<boolean> {
  const cached = adultCache.get(detailPath);
  if (cached && cached.expiresAt > Date.now()) return cached.adult;
  try {
    const data = await api<{ subject?: MbItem }>(
      `/wefeed-h5api-bff/detail?detailPath=${encodeURIComponent(detailPath)}`,
    );
    const adult = data.subject?.isPornographic === true;
    adultCache.set(detailPath, { expiresAt: Date.now() + ADULT_CACHE_TTL, adult });
    return adult;
  } catch {
    return false;
  }
}

async function filterSafeSeries(items: MbItem[] | undefined): Promise<Film[]> {
  const candidates = (items ?? []).filter(
    (item) =>
      toInteger(item.subjectType) === SERIES_SUBJECT_TYPE &&
      item.isPornographic !== true &&
      !hasAdultGenre(item),
  );
  const checks = await Promise.all(
    candidates.map(async (item) => ({
      item,
      // List responses usually include the adult flag; only inspect detail when
      // the provider omits it, instead of one request per card.
      adult:
        item.isPornographic === false
          ? false
          : await isAdultDetail(text(item.detailPath)),
    })),
  );
  return toSeriesList(checks.filter(({ adult }) => !adult).map(({ item }) => item));
}

const RETRY_ATTEMPTS = 2;
const RETRY_DELAY_MS = 500;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchMovieBox(url: string, init: RequestInit): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = isCloudflareWorker()
      ? await socketFetch(url, {
          method: init.method,
          headers: init.headers as Record<string, string> | undefined,
          body: typeof init.body === "string" ? init.body : undefined,
        })
      : await fetch(url, {
          ...init,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT),
        });
    if (
      attempt >= RETRY_ATTEMPTS ||
      (response.status !== 429 && response.status < 500)
    ) {
      return response;
    }
    const retryAfter = Number(response.headers.get("retry-after"));
    const delay =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 2000)
        : RETRY_DELAY_MS * (attempt + 1);
    await response.body?.cancel().catch(() => {});
    await sleep(delay);
  }
}

async function ensureToken(force = false): Promise<string> {
  if (!force && tokenCache && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  const response = await fetchMovieBox(
    `${BASE_URL}/wefeed-h5api-bff/home?host=${HOST}`,
    { headers: baseHeaders(), cache: "no-store" },
  );

  let token = "";
  const xUser = response.headers.get("x-user");
  if (xUser) {
    try {
      const parsed = JSON.parse(xUser) as { token?: unknown };
      token = text(parsed.token);
    } catch {
      token = "";
    }
  }
  if (!token) {
    const setCookie = response.headers.get("set-cookie") ?? "";
    const match = setCookie.match(/token=([^;]+)/);
    if (match) token = match[1];
  }
  if (!token) {
    throw new ProviderHttpError(response.ok ? 502 : response.status);
  }

  tokenCache = { token, expiresAt: Date.now() + TOKEN_TTL };
  return token;
}

// The MovieBox web player monkey-patches window.fetch and adds a set of
// "anti-bot" headers. The upstream preview gate checks them: without the
// non-breaking-space-terminated x-fetch-thief value it serves a ~20s promo
// clip (empty resolution) instead of the episode. Keep these byte-exact.
const FETCH_THIEF = "everyday\u00a0";
const FETCH_URL = "h5sec\u00a0";

function requiresFetchUrlHeader(path: string): boolean {
  return (
    path.startsWith("/wefeed-h5api-bff/detail") ||
    path.startsWith("/wefeed-h5api-bff/subject/play") ||
    path.startsWith("/wefeed-h5api-bff/subject/download")
  );
}

function api<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const method = options.method ?? "GET";
  const body = typeof options.body === "string" ? options.body : "";
  return cached(
    `moviebox:${method}:${path}:${body}`,
    REQUEST_CACHE_TTL,
    () => apiRequest<T>(path, options, retry),
  );
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const token = await ensureToken();
  const response = await fetchMovieBox(`${BASE_URL}${path}`, {
    ...options,
    headers: baseHeaders({
      Authorization: `Bearer ${token}`,
      Cookie: `token=${token}`,
      ...(requiresFetchUrlHeader(path)
        ? {
            "x-fetc-url": FETCH_URL,
            "x-fetch-thief": FETCH_THIEF,
          }
        : {}),
      ...(options.headers as Record<string, string> | undefined),
    }),
    cache: "no-store",
  });

  let payload: { code?: unknown; data?: unknown };
  try {
    payload = (await response.json()) as { code?: unknown; data?: unknown };
  } catch {
    throw new ProviderHttpError(response.status || 502);
  }

  if (response.status === 401 || payload.code === 401) {
    if (retry) {
      tokenCache = null;
      return apiRequest<T>(path, options, false);
    }
    throw new ProviderHttpError(401);
  }
  if (response.status === 404 || payload.code === 404) {
    throw new ProviderHttpError(404);
  }
  if (!response.ok || payload.code !== 0) {
    throw new ProviderHttpError(response.status || 502);
  }
  return payload.data as T;
}

async function fetchTrendingSeries(perPage: number): Promise<Film[]> {
  const data = await api<{ subjectList?: MbItem[] }>(
    `/wefeed-h5api-bff/subject/trending?page=1&perPage=${perPage}`,
  );
  return filterSafeSeries(data.subjectList);
}

async function fetchPopularSeries(): Promise<Film[]> {
  try {
    const data = await api<{
      operatingList?: { type?: unknown; title?: unknown; subjects?: MbItem[] }[];
    }>(`/wefeed-h5api-bff/home?host=${HOST}`);
    const films = (data.operatingList ?? [])
      .filter(
        (section) =>
          text(section.type) === "SUBJECTS_MOVIE" &&
          /trending drama/i.test(text(section.title)),
      )
      .flatMap((section) => section.subjects ?? []);
    const unique = dedupeFilms(await filterSafeSeries(films));
    if (unique.length > 0) return unique.slice(0, 18);
  } catch {
    // fall back to everyone-search below
  }
  const data = await api<{
    hot?: { category?: unknown; items?: MbItem[] }[];
  }>("/wefeed-h5api-bff/subject/everyone-search");
  const section = (data.hot ?? []).find((item) =>
    /tv|series/i.test(text(item.category)),
  );
  return filterSafeSeries(section?.items);
}

async function fetchRecommendedSeries(): Promise<Film[]> {
  const data = await api<{ items?: MbItem[] }>(
    "/wefeed-h5api-bff/subject/filter",
    {
      method: "POST",
      body: JSON.stringify({
        page: 1,
        perPage: 18,
        channelId: SERIES_SUBJECT_TYPE,
        sort: "ForYou",
      }),
    },
  );
  return filterSafeSeries(data.items);
}

export async function scrapeFeaturedSeries(): Promise<Film[]> {
  return fetchTrendingSeries(18);
}

export async function scrapePopularSeries(): Promise<Film[]> {
  return fetchPopularSeries();
}

export async function scrapeRecommendedSeries(): Promise<Film[]> {
  return fetchRecommendedSeries();
}

export async function scrapeSeries(): Promise<Film[]> {
  const [featured, popular, recommended] = await Promise.all([
    scrapeFeaturedSeries(),
    scrapePopularSeries(),
    scrapeRecommendedSeries(),
  ]);
  return dedupeFilms([...featured, ...popular, ...recommended]);
}

export async function searchMovieBoxSeries(
  query: string,
  page: number,
): Promise<{ films: Film[]; page: number; totalPages: number }> {
  const keyword = query.trim();
  if (!keyword) return { films: [], page: 1, totalPages: 0 };
  const perPage = 18;
  const data = await api<{
    items?: MbItem[];
    pager?: { page?: unknown; perPage?: unknown; totalCount?: unknown };
  }>("/wefeed-h5api-bff/subject/search", {
    method: "POST",
    body: JSON.stringify({
      keyword,
      page,
      perPage,
      subjectType: SERIES_SUBJECT_TYPE,
    }),
  });
  const currentPage = toInteger(data.pager?.page, page) || page;
  const totalCount = toInteger(data.pager?.totalCount);
  const totalPages =
    totalCount > 0 ? Math.max(1, Math.ceil(totalCount / perPage)) : 1;
  return {
    films: dedupeFilms(await filterSafeSeries(data.items)),
    page: currentPage,
    totalPages,
  };
}

function buildEpisodes(slug: string, seasons: MbSeason[]): Episode[] {
  return seasons.flatMap((season) => {
    const seasonNumber = toInteger(season.se);
    const maxEp = toInteger(season.maxEp);
    if (seasonNumber <= 0 || maxEp <= 0) return [];
    return Array.from({ length: maxEp }, (_, index) => {
      const number = index + 1;
      return {
        season: seasonNumber,
        number,
        title: `Episode ${number}`,
        slug: `s${seasonNumber}e${number}`,
        url: `/series/${encodeURIComponent(slug)}/stream?season=${seasonNumber}&episode=${number}`,
      };
    });
  });
}

type MovieBoxSibling = {
  subjectId: string;
  detailPath: string;
  original: boolean;
};

async function fetchSeriesDetailBundle(
  slug: string,
): Promise<{
  subjectId: string;
  detail: FilmDetail;
  siblings: MovieBoxSibling[];
}> {
  const data = await api<{
    subject?: MbItem;
    resource?: { seasons?: MbSeason[] };
    stars?: MbStar[];
  }>(`/wefeed-h5api-bff/detail?detailPath=${encodeURIComponent(slug)}`);
  const subject = data.subject;
  if (
    !subject ||
    toInteger(subject.subjectType) !== SERIES_SUBJECT_TYPE ||
    subject.isPornographic === true
  ) {
    throw new ProviderHttpError(404);
  }
  const subjectId = text(subject.subjectId);
  const detailPath = text(subject.detailPath) || slug;
  const title = text(subject.title);
  if (!subjectId || !title) throw new ProviderHttpError(404);

  const rating = toNumberOrNull(subject.imdbRatingValue);
  const stars = data.stars ?? [];
  const directors = Array.from(
    new Set(
      stars
        .filter((star) => toInteger(star.staffType) === 2)
        .map((star) => decodeEntities(text(star.name)))
        .filter(Boolean),
    ),
  );
  const cast = Array.from(
    new Set(
      stars
        .filter((star) => toInteger(star.staffType) === 1)
        .map((star) => decodeEntities(text(star.name)))
        .filter(Boolean),
    ),
  ).slice(0, 10);

  const slugValue = detailPath;
  const episodes = buildEpisodes(
    slugValue,
    Array.isArray(data.resource?.seasons) ? data.resource.seasons : [],
  );

  const recommendations = await api<{ items?: MbItem[] }>(
    `/wefeed-h5api-bff/subject/detail-rec?subjectId=${encodeURIComponent(subjectId)}&page=1&perPage=14`,
  )
    .then(async (result) =>
      (await filterSafeSeries(result.items)).filter(
        (item) => item.slug !== slugValue,
      ),
    )
    .catch(() => []);

  const detail: FilmDetail = {
    title,
    slug: slugValue,
    kind: "SERIES",
    url: `${BASE_URL}/movies/${encodeURIComponent(detailPath)}`,
    poster: posterOf(subject.cover),
    rating: rating === null ? null : Math.round(rating * 10) / 10,
    year: yearOf(subject.releaseDate),
    quality: "",
    duration: seasonDuration(subject),
    genres: genresOf(subject.genre),
    synopsis: decodeEntities(text(subject.description)),
    country: text(subject.countryName),
    directors,
    cast,
    votes: toNumberOrNull(subject.imdbRatingCount),
    releaseDate: text(subject.releaseDate),
    ratingAge: "",
    episodes,
    recommendations,
  };

  // MovieBox groups alternate uploads (original audio, dubs, subs) as "dubs".
  // The original upload usually carries the full encode ladder, so keep it as
  // a fallback source when the selected upload cannot be streamed.
  const seenSiblings = new Set<string>([subjectId]);
  const siblings: MovieBoxSibling[] = [];
  for (const dub of Array.isArray(subject.dubs) ? subject.dubs : []) {
    const siblingId = text(dub.subjectId);
    const siblingPath = text(dub.detailPath);
    if (
      !/^\d+$/.test(siblingId) ||
      !/^[A-Za-z0-9-]+$/.test(siblingPath) ||
      seenSiblings.has(siblingId)
    ) {
      continue;
    }
    seenSiblings.add(siblingId);
    siblings.push({
      subjectId: siblingId,
      detailPath: siblingPath,
      original: dub.original === true,
    });
  }
  siblings.sort((a, b) => Number(b.original) - Number(a.original));

  return { subjectId, detail, siblings };
}

export async function scrapeMovieBoxSeriesDetail(
  slug: string,
): Promise<FilmDetail> {
  const { detail } = await fetchSeriesDetailBundle(slug);
  return detail;
}

function refererFor(detailPath: string): string {
  return `${BASE_URL}/movies/${detailPath}`;
}

// MovieBox serves the play-only MP4 ladder from bcdnxw, which rejects
// Cloudflare Worker egress with HTTP 427 (host + Cloudflare IP WAF rule). The
// download CDN (bcdnw) and the DASH CDN (sbcdnw) stay reachable from Workers,
// and both are reachable from regular networks too. Only drop bcdnxw when
// running on Cloudflare so local/dev playback keeps the full ladder.
const CLOUDFLARE_BLOCKED_PLAY_HOSTS = new Set(["bcdnxw.hakunaymatata.com"]);

function isPlayUrlReachable(url: string): boolean {
  if (!isCloudflareWorker()) return true;
  try {
    return !CLOUDFLARE_BLOCKED_PLAY_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

// MovieBox returns a short preview clip (empty resolution, ~20s) instead of
// the episode when the upstream preview gate is active. Treat it as a promo
// and never expose it as a playable "360p" episode.
const PROMO_MAX_DURATION = 90;

function isPromoStream(stream: {
  duration?: unknown;
  resolutions?: unknown;
  resolution?: unknown;
}): boolean {
  const raw = stream.resolutions ?? stream.resolution;
  const resolution =
    typeof raw === "number" ? String(raw) : text(raw);
  if (!resolution || resolution === "0") return true;
  const duration = toInteger(stream.duration);
  return duration > 0 && duration <= PROMO_MAX_DURATION;
}

async function fetchPlayBundle(
  subjectId: string,
  detailPath: string,
  season: number,
  episode: number,
): Promise<PlayBundle> {
  const key = `${subjectId}:${detailPath}:${season}:${episode}`;
  const cached = playCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.bundle;

  const params = new URLSearchParams({
    subjectId,
    se: String(season),
    ep: String(episode),
    detailPath,
    streamSignType: "1",
  });
  const [playData, downloadData] = await Promise.all([
    api<MbPlayData>(`/wefeed-h5api-bff/subject/play?${params}`, {
      headers: { Referer: refererFor(detailPath) },
    }),
    api<MbDownloadData>(
      `/wefeed-h5api-bff/subject/download?${params}&lang=id`,
      { headers: { Referer: refererFor(detailPath) } },
    ).catch(() => ({ downloads: [] })),
  ]);
  const toStreams = (
    list: (MbPlayStream & { resolution?: unknown })[] | undefined,
  ) =>
    (list ?? [])
      .filter((stream) => !isPromoStream(stream))
      .flatMap((stream): MovieBoxStream[] => {
        const url = text(stream.url);
        if (!url || !isPlayUrlReachable(url)) return [];
        const rawResolution = stream.resolutions ?? stream.resolution;
        const resolution =
          (typeof rawResolution === "number"
            ? String(rawResolution)
            : text(rawResolution)) || "360";
        return [
          {
            id: text(stream.id),
            format: text(stream.format) || "MP4",
            resolution,
            url,
            source: "mp4",
          },
        ];
      });

  const downloadStreams = toStreams(downloadData.downloads);
  const playStreams = toStreams(playData.streams);
  const dashRaw = (playData.dash ?? []).find(
    (item) => text(item.url) && isPlayUrlReachable(text(item.url)),
  );
  const dash: MovieBoxDash | null = dashRaw
    ? {
        url: text(dashRaw.url),
        resolutions: text(dashRaw.resolutions)
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        signHeaderKey: text(dashRaw.signHeaderKey),
        signCookie: text(dashRaw.signCookie),
      }
    : null;

  const seen = new Set<string>();
  const streams: MovieBoxStream[] = [];
  const add = (stream: MovieBoxStream) => {
    if (seen.has(stream.resolution)) return;
    seen.add(stream.resolution);
    streams.push(stream);
  };
  downloadStreams.forEach(add);
  playStreams.forEach(add);
  if (dash && dashRaw) {
    for (const resolution of dash.resolutions) {
      add({
        id: text(dashRaw.id),
        format: "DASH",
        resolution,
        url: "",
        source: "dash",
      });
    }
  }

  const captionCandidate =
    [...playStreams, ...downloadStreams].find((stream) => stream.id) ??
    (dash && dashRaw && text(dashRaw.id)
      ? { id: text(dashRaw.id), format: "DASH" }
      : null);
  const bundle: PlayBundle = {
    streams,
    dash,
    captionSource: captionCandidate
      ? { id: captionCandidate.id, format: captionCandidate.format }
      : null,
  };
  playCache.set(key, { expiresAt: Date.now() + PLAY_CACHE_TTL, bundle });
  if (playCache.size > 200) playCache.clear();
  return bundle;
}

async function fetchCaptionList(
  subjectId: string,
  detailPath: string,
  season: number,
  episode: number,
  captionSource: PlayBundle["captionSource"],
): Promise<MovieBoxCaption[]> {
  if (!captionSource?.id) return [];
  const params = new URLSearchParams({
    format: captionSource.format,
    id: captionSource.id,
    subjectId,
  });
  const data = await api<{ captions?: MbCaption[] }>(
    `/wefeed-h5api-bff/subject/caption?${params}`,
    { headers: { Referer: refererFor(detailPath) } },
  );
  return (data.captions ?? []).flatMap((caption) => {
    const url = text(caption.url);
    const lan = text(caption.lan);
    if (!url || !lan) return [];
    return [{ lan, lanName: text(caption.lanName) || lan, url }];
  });
}

export async function playMovieBoxEpisode(
  subjectId: string,
  detailPath: string,
  season: number,
  episode: number,
): Promise<MovieBoxStream[]> {
  return (await fetchPlayBundle(subjectId, detailPath, season, episode)).streams;
}

export async function playMovieBoxDash(
  subjectId: string,
  detailPath: string,
  season: number,
  episode: number,
): Promise<MovieBoxDash | null> {
  return (await fetchPlayBundle(subjectId, detailPath, season, episode)).dash;
}

export function movieBoxReferer(detailPath: string): string {
  return refererFor(detailPath);
}

export async function findMovieBoxCaption(
  subjectId: string,
  detailPath: string,
  season: number,
  episode: number,
  lang: string,
): Promise<MovieBoxCaption | null> {
  const bundle = await fetchPlayBundle(subjectId, detailPath, season, episode);
  const captions = await fetchCaptionList(
    subjectId,
    detailPath,
    season,
    episode,
    bundle.captionSource,
  );
  return captions.find((caption) => caption.lan === lang) ?? null;
}

function bundleRank(bundle: PlayBundle): number {
  const hasMp4 = bundle.streams.some((stream) => stream.source === "mp4");
  if (isCloudflareWorker()) {
    // On Workers the bcdnxw MP4 ladder is blocked, so H.264 MP4 (download CDN)
    // is the most compatible source. DASH (HEVC) is the last resort.
    if (hasMp4) return 2;
    return bundle.streams.length > 0 ? 1 : 0;
  }
  return bundle.streams.length > 0 ? 2 : 0;
}

async function selectPlayBundle(
  subjectId: string,
  detailPath: string,
  siblings: MovieBoxSibling[],
  season: number,
  episode: number,
): Promise<{ subjectId: string; detailPath: string; bundle: PlayBundle }> {
  const primary = await fetchPlayBundle(subjectId, detailPath, season, episode);
  let chosen = { subjectId, detailPath, bundle: primary };
  let bestRank = bundleRank(primary);
  const wantsBetter = isCloudflareWorker() ? bestRank < 2 : bestRank === 0;
  if (!wantsBetter) return chosen;

  // The selected upload has no usable stream for this episode (missing,
  // VIP-locked, or blocked from Workers). Try the sibling uploads MovieBox
  // exposes for the same title, preferring the original audio upload.
  for (const sibling of siblings) {
    let candidate: PlayBundle;
    try {
      candidate = await fetchPlayBundle(
        sibling.subjectId,
        sibling.detailPath,
        season,
        episode,
      );
    } catch {
      continue;
    }
    const rank = bundleRank(candidate);
    if (rank > bestRank) {
      bestRank = rank;
      chosen = {
        subjectId: sibling.subjectId,
        detailPath: sibling.detailPath,
        bundle: candidate,
      };
      if (rank === 2) break;
    }
  }
  return chosen;
}

export async function getMovieBoxSeriesStream(
  slug: string,
  requestedSeason?: number,
  requestedEpisode?: number,
): Promise<MovieBoxSeriesStream> {
  const { subjectId, detail, siblings } = await fetchSeriesDetailBundle(slug);
  const target =
    detail.episodes.find(
      (item) =>
        item.season === requestedSeason && item.number === requestedEpisode,
    ) ??
    detail.episodes[0] ?? {
      season: requestedSeason && requestedSeason > 0 ? requestedSeason : 1,
      number: requestedEpisode && requestedEpisode > 0 ? requestedEpisode : 1,
    };
  const season = target.season;
  const episode = target.number;

  const chosen = await selectPlayBundle(
    subjectId,
    detail.slug,
    siblings,
    season,
    episode,
  );
  const streams = chosen.bundle.streams;
  const captions = await fetchCaptionList(
    chosen.subjectId,
    chosen.detailPath,
    season,
    episode,
    chosen.bundle.captionSource,
  )
    .then((list) => {
      const preferred = list.filter((caption) =>
        ["id", "in_id", "en"].includes(caption.lan),
      );
      return preferred.sort((a, b) => {
        const rank = (lan: string) =>
          lan === "id" || lan === "in_id" ? 0 : lan === "en" ? 1 : 2;
        return rank(a.lan) - rank(b.lan);
      });
    })
    .catch(() => []);

  return {
    subjectId: chosen.subjectId,
    streamDetailPath: chosen.detailPath,
    detail,
    season,
    episode,
    streams,
    captions: captions.map(({ lan, lanName }) => ({ lan, lanName })),
  };
}
