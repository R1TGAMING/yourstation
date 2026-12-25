import type { Title } from "@/lib/catalog";
import {
  fetchMediaList,
  mediaToTitle,
  searchMedia,
  type MediaItem,
} from "@/lib/media";

export type Series = MediaItem;

// Series are sourced from the MoviesTV (TMDB) catalog. MovieBox series remain
// reachable by slug for detail pages, but its playback is gated upstream.
export async function fetchSeries(): Promise<Series[]> {
  return fetchMediaList("/api/series/moviestv", "Gagal mengambil daftar series");
}

export async function fetchFeaturedSeries(): Promise<Series[]> {
  return fetchMediaList(
    "/api/series/moviestv/newest",
    "Gagal mengambil series unggulan",
  );
}

export async function fetchPopularSeries(): Promise<Series[]> {
  return fetchMediaList("/api/series/moviestv/popular", "Gagal mengambil series populer");
}

export async function fetchRecommendedSeries(): Promise<Series[]> {
  return fetchMediaList(
    "/api/series/moviestv/recommended",
    "Gagal mengambil rekomendasi series",
  );
}

export async function searchSeries(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ series: Series[]; page: number; totalPages: number }> {
  const result = await searchMedia(
    "/api/series/moviestv/search",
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
  return mediaToTitle(
    series,
    "SERIES",
    "Series pilihan dari MoviesTV.",
    "MoviesTV",
  );
}
