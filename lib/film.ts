import type { HeroSlide, Title } from "@/lib/catalog";
import {
  fetchMediaList,
  mediaToTitle,
  searchMedia,
  type MediaItem,
} from "@/lib/media";

export type Film = MediaItem;

export type { ApiMeta, ApiResponse } from "@/lib/media";

export type Episode = {
  season: number;
  number: number;
  title: string;
  slug: string;
  url: string;
};

export type FilmStreamServer = {
  name: string;
  url: string;
};

export type FilmProviderLink = {
  name: string;
  url: string;
  external: boolean;
};

export type FilmDetail = Film & {
  kind: "FILM" | "SERIES";
  synopsis: string;
  country: string;
  directors: string[];
  cast: string[];
  votes: number | null;
  releaseDate: string;
  ratingAge: string;
  episodes: Episode[];
  embedUrl?: string;
  streamingServers?: FilmStreamServer[];
  providers?: FilmProviderLink[];
  recommendations?: Film[];
};

export async function fetchFilms(): Promise<Film[]> {
  return fetchMediaList("/api/film/moviestv", "Gagal mengambil daftar film");
}

export async function searchFilms(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ films: Film[]; page: number; totalPages: number }> {
  const result = await searchMedia(
    "/api/film/moviestv/search",
    query,
    page,
    signal,
    "Gagal mencari film",
  );
  return { films: result.items, page: result.page, totalPages: result.totalPages };
}

export function filmToTitle(film: Film): Title {
  return mediaToTitle(
    film,
    "FILM",
    "Film pilihan dari MoviesTV.",
    "MoviesTV",
  );
}

export function buildHeroSlides(films: Title[]): HeroSlide[] {
  return films.slice(0, 4).map((film) => ({
    slug: film.slug,
    badge: `FILM • ${film.year} • ★ ${film.rating.toFixed(1)}`,
    title: film.title,
    synopsis: film.synopsis,
    image: film.poster,
  }));
}
