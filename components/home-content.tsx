"use client";

import { useMemo } from "react";
import { CatalogSection } from "@/components/catalog-section";
import { HeroSpotlight } from "@/components/hero-spotlight";
import { PosterShelf } from "@/components/poster-shelf";
import { RankedShelf } from "@/components/ranked-shelf";
import { SpotlightRow } from "@/components/spotlight-row";
import { Skeleton } from "@/components/ui/skeleton";
import { animeToTitle } from "@/lib/anime";
import { buildHeroSlides, filmToTitle } from "@/lib/film";
import { seriesToTitle } from "@/lib/series";
import {
  useFeaturedAnime,
  useFeaturedSeries,
  useFilms,
  usePopularAnime,
  usePopularSeries,
  useRecommendedAnime,
  useRecommendedSeries,
} from "@/hooks/use-catalog";

export function HomeContent() {
  const {
    films,
    status: filmStatus,
    error: filmError,
  } = useFilms();
  const featured = useFeaturedSeries();
  const popular = usePopularSeries();
  const recommended = useRecommendedSeries();
  const animeFeatured = useFeaturedAnime();
  const animePopular = usePopularAnime();
  const animeRecommended = useRecommendedAnime();

  const status =
    filmStatus === "loading" ||
    featured.status === "loading" ||
    popular.status === "loading" ||
    recommended.status === "loading" ||
    animeFeatured.status === "loading" ||
    animePopular.status === "loading" ||
    animeRecommended.status === "loading"
      ? "loading"
      : filmStatus === "error" ||
          featured.status === "error" ||
          popular.status === "error" ||
          recommended.status === "error" ||
          animeFeatured.status === "error" ||
          animePopular.status === "error" ||
          animeRecommended.status === "error"
        ? "error"
        : "ready";
  const error =
    filmError ??
    featured.error ??
    popular.error ??
    recommended.error ??
    animeFeatured.error ??
    animePopular.error ??
    animeRecommended.error;

  const catalog = useMemo(() => {
    const filmTitles = films
      .map(filmToTitle)
      .sort((a, b) => b.rating - a.rating);
    const featuredTitles = featured.series.slice(0, 14).map(seriesToTitle);
    const popularTitles = popular.series.slice(0, 14).map(seriesToTitle);
    const recommendedTitles = recommended.series.slice(0, 14).map(seriesToTitle);
    const seriesTitles = [...featuredTitles, ...popularTitles, ...recommendedTitles];
    const animeFeaturedTitles = animeFeatured.anime.slice(0, 14).map(animeToTitle);
    const animePopularTitles = animePopular.anime.slice(0, 14).map(animeToTitle);
    const animeRecommendedTitles = animeRecommended.anime.slice(0, 14).map(animeToTitle);
    const animeTitles = [
      ...animeFeaturedTitles,
      ...animePopularTitles,
      ...animeRecommendedTitles,
    ];

    return {
      heroSlides: buildHeroSlides(filmTitles),
      rankedTitles: filmTitles.slice(0, 5),
      filmShelf: filmTitles.slice(0, 14),
      featuredShelf: featuredTitles,
      popularShelf: popularTitles,
      recommendedShelf: recommendedTitles,
      animeFeaturedShelf: animeFeaturedTitles,
      animePopularShelf: animePopularTitles,
      animeRecommendedShelf: animeRecommendedTitles,
      spotlightTitles: filmTitles.slice(0, 3),
      allTitles: Array.from(
        new Map(
          [...filmTitles, ...seriesTitles, ...animeTitles].map((item) => [
            `${item.category}:${item.slug}`,
            item,
          ]),
        ).values(),
      ),
    };
  }, [
    films,
    featured.series,
    popular.series,
    recommended.series,
    animeFeatured.anime,
    animePopular.anime,
    animeRecommended.anime,
  ]);

  if (status === "loading") {
    return <HomeSkeleton />;
  }

  if (status === "error") {
    return (
      <main id="beranda" className="flex flex-1 items-center justify-center px-gutter-lg py-section">
        <div className="rounded-lg border border-border-subtle bg-surface-elevated px-gutter-lg py-16 text-center">
          <p className="font-headline text-headline-md text-on-surface">
            {filmError &&
            (featured.error ||
              popular.error ||
              recommended.error ||
              animeFeatured.error ||
              animePopular.error ||
              animeRecommended.error)
              ? "Gagal memuat katalog"
              : filmError
                ? "Gagal memuat film"
                : animeFeatured.error ||
                    animePopular.error ||
                    animeRecommended.error
                  ? "Gagal memuat anime"
                  : "Gagal memuat series"}
          </p>
          <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main id="beranda" className="flex-1">
      <HeroSpotlight slides={catalog.heroSlides} />
      <div className="mx-auto flex max-w-[1440px] flex-col gap-section px-gutter-lg py-section lg:px-page-margin">
        <RankedShelf items={catalog.rankedTitles} />
        <PosterShelf
          id="film-pilihan"
          heading="Film Pilihan"
          category="FILM"
          items={catalog.filmShelf}
        />
        <PosterShelf id="series-unggulan" heading="Series Unggulan" category="SERIES" items={catalog.featuredShelf} />
        <PosterShelf id="series-populer" heading="Series Populer" category="SERIES" items={catalog.popularShelf} />
        <PosterShelf id="series-rekomendasi" heading="Series Rekomendasi" category="SERIES" items={catalog.recommendedShelf} />
        <PosterShelf
          id="anime-terbaru"
          heading="Anime Terbaru"
          category="ANIME"
          items={catalog.animeFeaturedShelf}
        />
        <PosterShelf
          id="anime-populer"
          heading="Anime Populer"
          category="ANIME"
          items={catalog.animePopularShelf}
        />
        <PosterShelf
          id="anime-rating"
          heading="Anime Rating Tinggi"
          category="ANIME"
          items={catalog.animeRecommendedShelf}
        />
        <SpotlightRow items={catalog.spotlightTitles} />
        <CatalogSection items={catalog.allTitles} />
      </div>
    </main>
  );
}

function ShelfSkeleton({ heading, count }: { heading: string; count: number }) {
  return (
    <section aria-label={`Memuat ${heading}`} aria-busy="true">
      <div className="mb-gutter-lg flex items-center justify-between">
        <h2 className="font-headline text-headline-lg text-on-surface">{heading}</h2>
        <Skeleton className="h-4 w-16 rounded-full" />
      </div>
      <div className="grid grid-cols-2 items-stretch gap-gutter-lg sm:grid-cols-4 lg:grid-cols-7">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="flex flex-col gap-2">
            <Skeleton className="aspect-[2/3] w-full rounded-[8px]" />
            <Skeleton className="h-4 w-4/5 rounded-md" />
          </div>
        ))}
      </div>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <main id="beranda" className="flex-1" aria-busy="true">
      <div className="relative h-[520px] w-full overflow-hidden border-b border-border-subtle bg-surface">
        <Skeleton className="absolute inset-0 rounded-none bg-surface-elevated/70" />
        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-gutter-lg pb-10 lg:px-page-margin">
          <div className="flex max-w-xl flex-col items-start gap-gutter-lg">
            <Skeleton className="h-6 w-40 rounded-full" />
            <Skeleton className="h-10 w-3/4 rounded-md" />
            <Skeleton className="h-10 w-1/2 rounded-md" />
            <Skeleton className="h-4 w-full rounded-md" />
            <Skeleton className="h-4 w-5/6 rounded-md" />
            <div className="flex gap-gutter-md pt-gutter-xs">
              <Skeleton className="h-10 w-36 rounded-[8px]" />
              <Skeleton className="h-10 w-36 rounded-[8px]" />
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-col gap-section px-gutter-lg py-section lg:px-page-margin">
        <ShelfSkeleton heading="Populer Minggu Ini" count={5} />
        <ShelfSkeleton heading="Film Pilihan" count={7} />
        <ShelfSkeleton heading="Series Unggulan" count={7} />
        <ShelfSkeleton heading="Series Populer" count={7} />
        <ShelfSkeleton heading="Series Rekomendasi" count={7} />
        <ShelfSkeleton heading="Anime Terbaru" count={7} />
        <ShelfSkeleton heading="Anime Populer" count={7} />
        <ShelfSkeleton heading="Anime Rating Tinggi" count={7} />
      </div>
    </main>
  );
}
