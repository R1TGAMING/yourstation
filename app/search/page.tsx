import { Suspense } from "react";
import type { Metadata } from "next";
import { parseCategory } from "@/lib/search";
import { SearchResultsView } from "@/components/search-results";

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
  return <SearchResultsView query={query} category={category} />;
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
