import { provider } from "@/lib/provider";
import type { Film, FilmDetail } from "@/lib/film";
import {
  isMovieSlug,
  scrapeMovieDetail,
  searchMovies,
} from "@/lib/moviestv";
import {
  ProviderHttpError,
  scrapeFilmDetail,
  scrapeListing,
  scrapeRecommendation,
  scrapeSearch,
  scrapeSection,
} from "@/lib/scraper";

const providerUrl = (): string => {
  const entry = provider.film.find((item) => item.provider === "lk21");
  if (!entry) throw new Error("Provider film belum dikonfigurasi");
  return entry.url;
};

const providerSearchUrl = (): string => {
  const entry = provider.film.find((item) => item.provider === "lk21");
  if (!entry?.searchUrl) throw new Error("Provider film belum dikonfigurasi");
  return entry.searchUrl;
};

const providerSeriesUrl = (): string => {
  const entry = provider.series[0];
  if (!entry) throw new Error("Provider series belum dikonfigurasi");
  return entry.url;
};

const providerSeriesSearchUrl = (): string => {
  const entry = provider.series[0];
  if (!entry?.searchUrl) throw new Error("Provider series belum dikonfigurasi");
  return entry.searchUrl;
};

const providerSeriesDetailUrl = (): string => {
  const entry = provider.series[0];
  if (!entry?.detailUrl) throw new Error("Provider series belum dikonfigurasi");
  return entry.detailUrl;
};

export async function scrapeFeaturedFilms(): Promise<Film[]> {
  return scrapeSection(providerUrl(), "Film Terbaru");
}

export async function scrapePopularFilms(): Promise<Film[]> {
  return scrapeSection(providerUrl(), "TOP BULAN INI");
}

export async function scrapeRecommendedFilms(): Promise<Film[]> {
  return scrapeRecommendation(providerUrl());
}

export async function searchLk21Films(
  query: string,
  page: number,
): Promise<{ films: Film[]; page: number; totalPages: number }> {
  return scrapeSearch(providerSearchUrl(), query, page);
}

export async function scrapeFeaturedSeries(): Promise<Film[]> {
  return scrapeListing(providerSeriesUrl(), "/latest-series");
}

export async function scrapePopularSeries(): Promise<Film[]> {
  return scrapeListing(providerSeriesUrl(), "/top-series-today");
}

export async function scrapeRecommendedSeries(): Promise<Film[]> {
  return scrapeRecommendation(providerSeriesUrl(), "series");
}

export async function searchLk21Series(
  query: string,
  page: number,
): Promise<{ films: Film[]; page: number; totalPages: number }> {
  return scrapeSearch(providerSeriesSearchUrl(), query, page, "series");
}

export async function scrapeSeries(): Promise<Film[]> {
  const [featured, popular, recommended] = await Promise.all([
    scrapeFeaturedSeries(),
    scrapePopularSeries(),
    scrapeRecommendedSeries(),
  ]);
  const seen = new Set<string>();
  return [...featured, ...popular, ...recommended].filter((item) => {
    if (seen.has(item.slug)) return false;
    seen.add(item.slug);
    return true;
  });
}

export async function scrapeFilmDetailBySlug(slug: string): Promise<FilmDetail> {
  return scrapeFilmDetail(providerUrl(), slug);
}

export async function scrapeSeriesDetailBySlug(
  slug: string,
): Promise<FilmDetail> {
  return scrapeFilmDetail(providerSeriesDetailUrl(), slug);
}

function normalizeTitle(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function findFilmMatch(
  films: Film[],
  title: string,
  year: number | null,
): Film | null {
  const target = normalizeTitle(title);
  if (!target) return null;
  const matchesYear = (film: Film) =>
    year === null || film.year === null || Math.abs(film.year - year) <= 1;
  const exact = films.find(
    (film) => normalizeTitle(film.title) === target && matchesYear(film),
  );
  if (exact) return exact;
  return (
    films.find((film) => {
      if (!matchesYear(film)) return false;
      const candidate = normalizeTitle(film.title);
      return candidate.includes(target) || target.includes(candidate);
    }) ?? null
  );
}

function lk21SearchUrl(title: string): string {
  const url = new URL(providerSearchUrl());
  url.searchParams.set("s", title);
  return url.href;
}

async function resolveLk21Url(title: string, year: number | null): Promise<string> {
  const fallback = lk21SearchUrl(title);
  try {
    const result = await searchLk21Films(title, 1);
    return findFilmMatch(result.films, title, year)?.url ?? fallback;
  } catch {
    return fallback;
  }
}

async function resolveMoviesTvUrl(title: string, year: number | null): Promise<string> {
  try {
    const result = await searchMovies(title, 1);
    const match = findFilmMatch(result.films, title, year);
    if (match) return `/title/${encodeURIComponent(match.slug)}/stream`;
  } catch {
    // fall through to local search
  }
  return `/search?q=${encodeURIComponent(title)}&kategori=FILM`;
}

// Detail links are keyed by slug only, so resolve whichever provider owns it.
export async function scrapeDetailBySlug(slug: string): Promise<FilmDetail> {
  if (isMovieSlug(slug)) {
    const detail = await scrapeMovieDetail(slug);
    const lk21Url = await resolveLk21Url(detail.title, detail.year);
    return {
      ...detail,
      providers: [
        {
          name: "MoviesTV",
          url: `/title/${encodeURIComponent(slug)}/stream`,
          external: false,
        },
        { name: "LK21", url: lk21Url, external: true },
      ],
    };
  }
  try {
    const detail = await scrapeFilmDetailBySlug(slug);
    if (detail.kind !== "FILM") return detail;
    const moviesTvUrl = await resolveMoviesTvUrl(detail.title, detail.year);
    return {
      ...detail,
      providers: [
        { name: "MoviesTV", url: moviesTvUrl, external: false },
        { name: "LK21", url: detail.url, external: true },
      ],
    };
  } catch (error) {
    if (!(error instanceof ProviderHttpError && error.status === 404)) throw error;
    return scrapeSeriesDetailBySlug(slug);
  }
}

export async function scrapeFilms(): Promise<Film[]> {
  const [featured, popular, recommended] = await Promise.all([
    scrapeFeaturedFilms(),
    scrapePopularFilms(),
    scrapeRecommendedFilms(),
  ]);
  const seen = new Set<string>();
  return [...featured, ...popular, ...recommended].filter((film) => {
    if (seen.has(film.slug)) return false;
    seen.add(film.slug);
    return true;
  });
}
