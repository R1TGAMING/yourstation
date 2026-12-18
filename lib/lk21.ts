import { provider } from "@/lib/provider";
import type { Film, FilmDetail } from "@/lib/film";
import {
  ProviderHttpError,
  scrapeFilmDetail,
  scrapeListing,
  scrapeRecommendation,
  scrapeSearch,
  scrapeSection,
} from "@/lib/scraper";

const providerUrl = (): string => {
  const entry = provider.film[0];
  if (!entry) throw new Error("Provider film belum dikonfigurasi");
  return entry.url;
};

const providerSearchUrl = (): string => {
  const entry = provider.film[0];
  if (!entry) throw new Error("Provider film belum dikonfigurasi");
  return entry.searchUrl;
};

const providerSeriesUrl = (): string => {
  const entry = provider.series[0];
  if (!entry) throw new Error("Provider series belum dikonfigurasi");
  return entry.url;
};

const providerSeriesSearchUrl = (): string => {
  const entry = provider.series[0];
  if (!entry) throw new Error("Provider series belum dikonfigurasi");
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

// Detail links are keyed by slug only, so resolve whichever provider owns it.
export async function scrapeDetailBySlug(slug: string): Promise<FilmDetail> {
  try {
    return await scrapeFilmDetailBySlug(slug);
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
