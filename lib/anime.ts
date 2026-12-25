import type { Title } from "@/lib/catalog";
import {
  fetchMediaList,
  mediaToTitle,
  searchMedia,
  type MediaItem,
} from "@/lib/media";

export type Anime = MediaItem;

export type AnimeEpisode = {
  number: number;
  title: string;
  slug: string;
  url: string;
  date: string;
};

export type AnimeDetail = Anime & {
  synopsis: string;
  studio: string;
  season: string;
  status: string;
  type: string;
  releaseDate: string;
  episodes: AnimeEpisode[];
};

export type AnimeMirror = {
  label: string;
  embedUrl: string;
};

export type AnimeEpisodeStream = {
  title: string;
  episode: number | null;
  slug: string;
  url: string;
  animeSlug: string;
  animeTitle: string;
  embedUrl: string;
  mirrors: AnimeMirror[];
};

export async function fetchAnime(): Promise<Anime[]> {
  return fetchMediaList("/api/anime/samehadaku", "Gagal mengambil daftar anime");
}

export async function fetchFeaturedAnime(): Promise<Anime[]> {
  return fetchMediaList(
    "/api/anime/samehadaku/newest",
    "Gagal mengambil anime unggulan",
  );
}

export async function fetchPopularAnime(): Promise<Anime[]> {
  return fetchMediaList("/api/anime/samehadaku/popular", "Gagal mengambil anime populer");
}

export async function fetchRecommendedAnime(): Promise<Anime[]> {
  return fetchMediaList(
    "/api/anime/samehadaku/recommended",
    "Gagal mengambil rekomendasi anime",
  );
}

export async function searchAnime(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ anime: Anime[]; page: number; totalPages: number }> {
  const result = await searchMedia(
    "/api/anime/samehadaku/search",
    query,
    page,
    signal,
    "Gagal mencari anime",
  );
  return {
    anime: result.items,
    page: result.page,
    totalPages: result.totalPages,
  };
}

export function animeDetailPath(slug: string): string {
  return `/anime/${encodeURIComponent(slug)}`;
}

export function animeEpisodePath(
  animeSlug: string,
  episodeSlug: string,
): string {
  return `${animeDetailPath(animeSlug)}/episode/${encodeURIComponent(episodeSlug)}`;
}

export function animeToTitle(anime: Anime): Title {
  return mediaToTitle(
    anime,
    "ANIME",
    "Anime pilihan dari Samehadaku.",
    "Samehadaku",
  );
}
