"use client";

import { useMemo, useState } from "react";
import { PosterCard } from "@/components/poster-card";
import { SearchFilters } from "@/components/search-filters";
import { SearchResultsSkeleton } from "@/components/search-results-skeleton";
import { seedTitles } from "@/lib/catalog";
import { filmToTitle } from "@/lib/film";
import { filterTitles, type CategoryFilter } from "@/lib/search";
import { useFilmSearch, useFilms } from "@/hooks/use-films";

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

  const catalog = useFilms(!hasQuery);
  const search = useFilmSearch(trimmedQuery, page);

  const activeStatus = hasQuery ? search.status : catalog.status;
  const error = hasQuery ? search.error : catalog.error;

  const results = useMemo(() => {
    let filmTitles;
    if (hasQuery) {
      if (search.status !== "ready") return [];
      filmTitles = search.films.map(filmToTitle);
    } else {
      if (catalog.status !== "ready") return [];
      filmTitles = catalog.films.map(filmToTitle);
    }

    const seeds = hasQuery && page > 1 ? [] : seedTitles;
    return filterTitles([...filmTitles, ...seeds], trimmedQuery, category);
  }, [hasQuery, search.films, search.status, catalog.films, catalog.status, page, trimmedQuery, category]);

  const totalPages = hasQuery && search.status === "ready" ? search.totalPages : 1;

  return (
    <div className="flex flex-col gap-section">
      <div className="flex flex-col gap-gutter-md">
        <h1 className="font-headline text-headline-lg text-on-surface">
          {trimmedQuery ? `Hasil untuk “${trimmedQuery}”` : "Jelajahi Semua Koleksi"}
        </h1>
        <p className="font-body text-body-sm text-on-surface-muted">
          {activeStatus === "loading"
            ? hasQuery
              ? "Mencari film di LK21…"
              : "Memuat daftar film…"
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
              <PosterCard key={item.slug} item={item} />
            ))}
          </div>
          {totalPages > 1 ? (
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
          ) : null}
        </>
      ) : activeStatus === "ready" ? (
        <div className="rounded-lg border border-border-subtle bg-surface-elevated px-gutter-lg py-16 text-center">
          <p className="font-headline text-headline-md text-on-surface">
            Tidak ada tayangan ditemukan
          </p>
          <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted">
            Coba kata kunci lain atau ubah filter kategori.
          </p>
        </div>
      ) : activeStatus === "error" ? (
        <div className="rounded-lg border border-border-subtle bg-surface-elevated px-gutter-lg py-16 text-center">
          <p className="font-headline text-headline-md text-on-surface">
            {hasQuery ? "Gagal mencari film" : "Gagal memuat film"}
          </p>
          <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted">
            {error ?? "Coba muat ulang halaman."}
          </p>
        </div>
      ) : null}
    </div>
  );
}
