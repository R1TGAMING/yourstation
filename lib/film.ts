import type { HeroSlide, Title } from "@/lib/catalog";

export type Film = {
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

export type FilmDetail = Film & {
  synopsis: string;
  country: string;
  directors: string[];
  cast: string[];
  votes: number | null;
  releaseDate: string;
  ratingAge: string;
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

export async function fetchFilms(): Promise<Film[]> {
  const response = await fetch("/api/film");
  const payload = (await response.json()) as ApiResponse<Film[]>;
  if (!response.ok) {
    throw new Error(payload.message || "Gagal mengambil daftar film");
  }
  return payload.data;
}

export async function searchFilms(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ films: Film[]; page: number; totalPages: number }> {
  const params = new URLSearchParams({ q: query, page: String(page) });
  const response = await fetch(`/api/film/search?${params}`, { signal });
  const payload = (await response.json()) as ApiResponse<Film[]>;
  if (!response.ok) {
    throw new Error(payload.message || "Gagal mencari film");
  }
  return {
    films: payload.data,
    page: payload.meta?.page ?? page,
    totalPages: payload.meta?.totalPages ?? 1,
  };
}

export function filmToTitle(film: Film): Title {
  const meta = [film.genres.join(", "), film.quality, film.duration]
    .filter(Boolean)
    .join(" • ");

  return {
    slug: film.slug,
    title: film.title,
    category: "FILM",
    year: film.year ?? 0,
    rating: film.rating ?? 0,
    platform: "LK21",
    access: "Gratis",
    synopsis: meta || "Film pilihan dari LK21.",
    poster: film.poster,
  };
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
