import type { Category, Title } from "@/lib/catalog";
import { posterSrc } from "@/lib/poster";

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
  const response = await fetch(endpoint);
  const payload = (await response.json()) as ApiResponse<MediaItem[]>;
  if (!response.ok) {
    throw new Error(payload.message || fallbackMessage);
  }
  return payload.data;
}

export async function searchMedia(
  endpoint: string,
  query: string,
  page = 1,
  signal?: AbortSignal,
  fallbackMessage = "Gagal mencari",
): Promise<{ items: MediaItem[]; page: number; totalPages: number }> {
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
