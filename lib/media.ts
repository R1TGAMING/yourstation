import type { Category, Title } from "@/lib/catalog";
import { posterSrc } from "@/lib/poster";

const CLIENT_CACHE_TTL = 60_000;
const clientCache = new Map<string, { expiresAt: number; value: unknown }>();
const clientInflight = new Map<string, Promise<unknown>>();

function cachedClient<T>(
  key: string,
  load: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (typeof window === "undefined") return load();
  const hit = clientCache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return Promise.resolve(hit.value as T);
  }
  // Abortable callers must not share an in-flight promise: when the first
  // caller aborts (React Strict Mode remount, fast typing), reusing its
  // promise rejects the second caller with "signal is aborted without reason".
  const pending = signal ? undefined : clientInflight.get(key);
  if (pending) return pending as Promise<T>;
  const promise = load()
    .then((value) => {
      clientCache.set(key, {
        expiresAt: Date.now() + CLIENT_CACHE_TTL,
        value,
      });
      return value;
    })
    .finally(() => {
      if (clientInflight.get(key) === promise) clientInflight.delete(key);
    });
  if (!signal) clientInflight.set(key, promise);
  return promise;
}

export type MediaItem = {
  title: string;
  slug: string;
  url: string;
  poster: string;
  rating: number | null;
  year: number | null;
  quality: string;
  duration: string;
  genres: string[];
};

export type ApiMeta = {
  page: number;
  totalPages: number;
};

export type ApiResponse<T> = {
  status: number;
  message: string;
  data: T;
  meta?: ApiMeta;
};

export async function fetchMediaList(
  endpoint: string,
  fallbackMessage: string,
): Promise<MediaItem[]> {
  return cachedClient(`list:${endpoint}`, async () => {
    const response = await fetch(endpoint);
    const payload = (await response.json()) as ApiResponse<MediaItem[]>;
    if (!response.ok) {
      throw new Error(payload.message || fallbackMessage);
    }
    return payload.data;
  });
}

export async function searchMedia(
  endpoint: string,
  query: string,
  page = 1,
  signal?: AbortSignal,
  fallbackMessage = "Gagal mencari",
): Promise<{ items: MediaItem[]; page: number; totalPages: number }> {
  return cachedClient(
    `search:${endpoint}:${query}:${page}`,
    async () => {
      const params = new URLSearchParams({ q: query, page: String(page) });
      const response = await fetch(`${endpoint}?${params}`, { signal });
      const payload = (await response.json()) as ApiResponse<MediaItem[]>;
      if (!response.ok) {
        throw new Error(payload.message || fallbackMessage);
      }
      return {
        items: payload.data,
        page: payload.meta?.page ?? page,
        totalPages: payload.meta?.totalPages ?? 1,
      };
    },
    signal,
  );
}

export function mediaToTitle(
  item: MediaItem,
  category: Category,
  fallbackSynopsis: string,
  platform = "LK21",
): Title {
  const meta = [item.genres.join(", "), item.quality, item.duration]
    .filter(Boolean)
    .join(" • ");

  return {
    slug: item.slug,
    title: item.title,
    category,
    year: item.year ?? 0,
    rating: item.rating ?? 0,
    platform,
    access: "Gratis",
    synopsis: meta || fallbackSynopsis,
    poster: posterSrc(item.poster),
  };
}
