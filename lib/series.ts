import type { Title } from "@/lib/catalog";
import {
  fetchMediaList,
  mediaToTitle,
  searchMedia,
  type MediaItem,
} from "@/lib/media";

export type Series = MediaItem;

export async function fetchSeries(): Promise<Series[]> {
  return fetchMediaList("/api/series", "Gagal mengambil daftar series");
}

export async function searchSeries(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ series: Series[]; page: number; totalPages: number }> {
  const result = await searchMedia(
    "/api/series/search",
    query,
    page,
    signal,
    "Gagal mencari series",
  );
  return {
    series: result.items,
    page: result.page,
    totalPages: result.totalPages,
  };
}

export function seriesToTitle(series: Series): Title {
  return mediaToTitle(series, "SERIES", "Series pilihan dari LK21.");
}
