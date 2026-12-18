import { provider } from "@/lib/provider";
import type { Film, FilmDetail } from "@/lib/film";
import {
  scrapeFilmDetail,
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

export async function scrapeFilmDetailBySlug(slug: string): Promise<FilmDetail> {
  return scrapeFilmDetail(providerUrl(), slug);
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
