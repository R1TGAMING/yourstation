"use client";

import { useMemo, useState } from "react";
import { PosterCard } from "@/components/poster-card";
import { SearchFilters } from "@/components/search-filters";
import { SearchResultsSkeleton } from "@/components/search-results-skeleton";
import { animeToTitle } from "@/lib/anime";
import { filmToTitle } from "@/lib/film";
import { seriesToTitle } from "@/lib/series";
import { filterTitles, type CategoryFilter } from "@/lib/search";
import {
  useAnime,
  useAnimeSearch,
  useFilmSearch,
  useFilms,
  useSeries,
  useSeriesSearch,
} from "@/hooks/use-catalog";

type SearchResultsViewProps = {
  query: string;
  category: CategoryFilter;
};

type PageState = {
  key: string;
  page: number;
};

export function SearchResultsView({ query, category }: SearchResultsViewProps) {
  const trimmedQuery = query.trim();
  const hasQuery = trimmedQuery.length > 0;
  const resultKey = `${trimmedQuery}|${category}`;
  const [pageState, setPageState] = useState<PageState>({ key: resultKey, page: 1 });
  const page = pageState.key === resultKey ? pageState.page : 1;

  const isSeriesSearch = hasQuery && category === "SERIES";
  const isAnimeSearch = hasQuery && category === "ANIME";
  const isGlobalSearch = hasQuery && category === "ALL";
  const catalogFilms = useFilms(!hasQuery);
  const catalogSeries = useSeries(!hasQuery);
  const catalogAnime = useAnime(!hasQuery);
  const filmSearch = useFilmSearch(
    trimmedQuery,
    page,
    hasQuery && !isSeriesSearch && !isAnimeSearch,
  );
  const seriesSearch = useSeriesSearch(trimmedQuery, page, isSeriesSearch);
  const globalSeriesSearch = useSeriesSearch(trimmedQuery, page, isGlobalSearch);
  const animeSearch = useAnimeSearch(
    trimmedQuery,
    page,
    isAnimeSearch || isGlobalSearch,
  );

  const catalogStatus =
    catalogFilms.status === "loading" ||
    catalogSeries.status === "loading" ||
    catalogAnime.status === "loading"
      ? "loading"
      : catalogFilms.status === "error" ||
          catalogSeries.status === "error" ||
          catalogAnime.status === "error"
        ? "error"
        : "ready";
  const catalogError =
    catalogFilms.error ?? catalogSeries.error ?? catalogAnime.error;

  const globalStatuses = [
    filmSearch.status,
    globalSeriesSearch.status,
    animeSearch.status,
  ];
  const activeStatus = !hasQuery
    ? catalogStatus
    : isSeriesSearch
      ? seriesSearch.status
      : isAnimeSearch
        ? animeSearch.status
        : isGlobalSearch
          ? globalStatuses.includes("error")
            ? "error"
            : globalStatuses.every((value) => value === "ready")
              ? "ready"
              : "loading"
          : filmSearch.status;
  const error = !hasQuery
    ? catalogError
    : isSeriesSearch
      ? seriesSearch.error
      : isAnimeSearch
        ? animeSearch.error
        : isGlobalSearch
          ? filmSearch.error ??
            globalSeriesSearch.error ??
            animeSearch.error
          : filmSearch.error;

  const results = useMemo(() => {
    if (!hasQuery) {
      if (
        catalogFilms.status !== "ready" ||
        catalogSeries.status !== "ready" ||
        catalogAnime.status !== "ready"
      ) {
        return [];
      }
      return filterTitles(
        [
          ...catalogFilms.films.map(filmToTitle),
          ...catalogSeries.series.map(seriesToTitle),
          ...catalogAnime.anime.map(animeToTitle),
        ],
        trimmedQuery,
        category,
      );
    }

    if (isSeriesSearch) {
      if (seriesSearch.status !== "ready") return [];
      return seriesSearch.series.map(seriesToTitle);
    }

    if (isAnimeSearch) {
      if (animeSearch.status !== "ready") return [];
      return animeSearch.anime.map(animeToTitle);
    }

    if (isGlobalSearch) {
      if (
        filmSearch.status !== "ready" ||
        globalSeriesSearch.status !== "ready" ||
        animeSearch.status !== "ready"
      ) {
        return [];
      }
      return filterTitles(
        [
          ...filmSearch.films.map(filmToTitle),
          ...globalSeriesSearch.series.map(seriesToTitle),
          ...animeSearch.anime.map(animeToTitle),
        ],
        trimmedQuery,
        category,
      );
    }

    if (filmSearch.status !== "ready") return [];
    return filterTitles(
      filmSearch.films.map(filmToTitle),
      trimmedQuery,
      category,
    );
  }, [
    hasQuery,
    isSeriesSearch,
    isAnimeSearch,
    isGlobalSearch,
    filmSearch.films,
    filmSearch.status,
    seriesSearch.series,
    seriesSearch.status,
    globalSeriesSearch.series,
    globalSeriesSearch.status,
    animeSearch.anime,
    animeSearch.status,
    catalogFilms.films,
    catalogFilms.status,
    catalogSeries.series,
    catalogSeries.status,
    catalogAnime.anime,
    catalogAnime.status,
    trimmedQuery,
    category,
  ]);

  const totalPages = !hasQuery
    ? 1
    : isSeriesSearch
      ? seriesSearch.status === "ready"
        ? seriesSearch.totalPages
        : 1
      : isAnimeSearch
        ? animeSearch.status === "ready"
          ? animeSearch.totalPages
          : 1
        : isGlobalSearch
          ? Math.max(
              filmSearch.totalPages,
              globalSeriesSearch.totalPages,
              animeSearch.totalPages,
            )
          : filmSearch.status === "ready"
            ? filmSearch.totalPages
            : 1;

  const loadingText = !hasQuery
    ? "Memuat daftar film, series, dan anime…"
    : isSeriesSearch
      ? "Mencari series di MoviesTV & MovieBox HD…"
      : isAnimeSearch
        ? "Mencari anime di Samehadaku…"
        : isGlobalSearch
          ? "Mencari film, series, dan anime…"
          : "Mencari film di MoviesTV…";
  const errorHeading = !hasQuery
    ? catalogFilms.error
      ? "Gagal memuat film"
      : catalogSeries.error
        ? "Gagal memuat series"
        : "Gagal memuat anime"
    : isSeriesSearch
      ? "Gagal mencari series"
      : isAnimeSearch
        ? "Gagal mencari anime"
        : isGlobalSearch
          ? "Gagal mencari tayangan"
          : "Gagal mencari film";

  // Provider totalPages is for the mixed movie+series payload, so a series
  // search page can be empty. Keep pagination visible on empty pages so
  // the user can still navigate back/forward.
  const paginationNav = totalPages > 1 ? (
    <nav
      aria-label="Navigasi halaman hasil pencarian"
      className="flex flex-wrap items-center justify-center gap-gutter-md"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => setPageState({ key: resultKey, page: page - 1 })}
        className="rounded-full border border-border-subtle bg-surface-elevated px-4 py-1.5 font-label text-label-md text-on-surface transition-colors duration-150 hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-40"
      >
        Sebelumnya
      </button>
      <span className="font-body text-body-sm text-on-surface-muted">
        Halaman {page} dari {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => setPageState({ key: resultKey, page: page + 1 })}
        className="rounded-full border border-border-subtle bg-surface-elevated px-4 py-1.5 font-label text-label-md text-on-surface transition-colors duration-150 hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-40"
      >
        Berikutnya
      </button>
    </nav>
  ) : null;

  return (
    <div className="flex flex-col gap-section">
      <div className="flex flex-col gap-gutter-md">
        <h1 className="font-headline text-headline-lg text-on-surface">
          {trimmedQuery ? `Hasil untuk “${trimmedQuery}”` : "Jelajahi Semua Koleksi"}
        </h1>
        <p className="font-body text-body-sm text-on-surface-muted">
          {activeStatus === "loading"
            ? loadingText
            : activeStatus === "error"
              ? error
              : `${results.length} tayangan${category !== "ALL" ? ` • kategori ${category}` : ""}${
                  totalPages > 1 ? ` • halaman ${page} dari ${totalPages}` : ""
                }`}
        </p>
        <SearchFilters initialQuery={query} initialCategory={category} />
      </div>

      {activeStatus === "loading" ? (
        <SearchResultsSkeleton showHeader={false} />
      ) : activeStatus === "ready" && results.length > 0 ? (
        <>
          <div className="grid grid-cols-2 items-stretch gap-gutter-lg sm:grid-cols-4 lg:grid-cols-7">
            {results.map((item) => (
              <PosterCard key={`${item.category}-${item.slug}`} item={item} />
            ))}
          </div>
          {paginationNav}
        </>
      ) : activeStatus === "ready" ? (
        <>
          <div className="rounded-lg border border-border-subtle bg-surface-elevated px-gutter-lg py-16 text-center">
            <p className="font-headline text-headline-md text-on-surface">
              Tidak ada tayangan ditemukan
            </p>
            <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted">
              Coba kata kunci lain atau ubah filter kategori.
            </p>
          </div>
          {paginationNav}
        </>
      ) : activeStatus === "error" ? (
        <div className="rounded-lg border border-border-subtle bg-surface-elevated px-gutter-lg py-16 text-center">
          <p className="font-headline text-headline-md text-on-surface">
            {errorHeading}
          </p>
          <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted">
            {error ?? "Coba muat ulang halaman."}
          </p>
        </div>
      ) : null}
    </div>
  );
}
