import { Suspense } from "react";
import type { Metadata } from "next";
import { parseCategory } from "@/lib/search";
import { SearchResultsView } from "@/components/search-results";
import { SearchResultsSkeleton } from "@/components/search-results-skeleton";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Pencarian Film, Series & Anime",
  description:
    "Cari film, series, dan anime di YourStation beserta sinopsis, rating, genre, dan platform resmi tempat menontonnya.",
  path: "/search",
  noindex: true,
});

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
        <Suspense fallback={<SearchResultsSkeleton />}>
          <SearchResults searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
