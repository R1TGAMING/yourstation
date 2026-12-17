import { Suspense } from "react";
import type { Metadata } from "next";
import { titles } from "@/lib/catalog";
import { filterTitles, parseCategory } from "@/lib/search";
import { PosterCard } from "@/components/poster-card";
import { SearchFilters } from "@/components/search-filters";

export const metadata: Metadata = {
  title: "Hasil Pencarian — YourStation",
  description:
    "Hasil pencarian film, series, dan anime di YourStation beserta platform resmi tempat menontonnya.",
};

type SearchParams = PageProps<"/search">["searchParams"];

async function SearchResults({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawQuery = params.q;
  const query = Array.isArray(rawQuery) ? (rawQuery[0] ?? "") : (rawQuery ?? "");
  const category = parseCategory(params.kategori);
  const results = filterTitles(titles, query, category);

  return (
    <div className="flex flex-col gap-section">
      <div className="flex flex-col gap-gutter-md">
        <h1 className="font-headline text-headline-lg text-on-surface">
          {query.trim() ? `Hasil untuk “${query.trim()}”` : "Jelajahi Semua Koleksi"}
        </h1>
        <p className="font-body text-body-sm text-on-surface-muted">
          {results.length} tayangan
          {category !== "ALL" ? ` • kategori ${category}` : ""}
        </p>
        <SearchFilters initialQuery={query} initialCategory={category} />
      </div>

      {results.length > 0 ? (
        <div className="grid grid-cols-2 items-stretch gap-gutter-lg sm:grid-cols-4 lg:grid-cols-7">
          {results.map((item) => (
            <PosterCard key={item.slug} item={item} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-border-subtle bg-surface-elevated px-gutter-lg py-16 text-center">
          <p className="font-headline text-headline-md text-on-surface">
            Tidak ada tayangan ditemukan
          </p>
          <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted">
            Coba kata kunci lain atau ubah filter kategori.
          </p>
        </div>
      )}
    </div>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="flex-1">
      <div className="mx-auto max-w-[1440px] px-gutter-lg py-section lg:px-page-margin">
        <Suspense
          fallback={
            <p className="font-body text-body-sm text-on-surface-muted">Memuat hasil pencarian…</p>
          }
        >
          <SearchResults searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
