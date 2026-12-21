"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { CatalogSection } from "@/components/catalog-section";
import { HeroSpotlight } from "@/components/hero-spotlight";
import { LastWatchedShelf } from "@/components/last-watched-shelf";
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

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (inView) return;
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setInView(true);
        observer.disconnect();
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView]);

  return { ref, inView };
}

const shelfSkeletonCount = 7;

export function HomeContent() {
  const { films, status: filmStatus, error: filmError } = useFilms();

  const seriesFeaturedView = useInView<HTMLDivElement>();
  const seriesPopularView = useInView<HTMLDivElement>();
  const seriesRecommendedView = useInView<HTMLDivElement>();
  const animeFeaturedView = useInView<HTMLDivElement>();
  const animePopularView = useInView<HTMLDivElement>();
  const animeRecommendedView = useInView<HTMLDivElement>();
  const catalogView = useInView<HTMLDivElement>();

  const catalogInView = catalogView.inView;
  const featured = useFeaturedSeries(seriesFeaturedView.inView || catalogInView);
  const popular = usePopularSeries(seriesPopularView.inView || catalogInView);
  const recommended = useRecommendedSeries(seriesRecommendedView.inView || catalogInView);
  const animeFeatured = useFeaturedAnime(animeFeaturedView.inView || catalogInView);
  const animePopular = usePopularAnime(animePopularView.inView || catalogInView);
  const animeRecommended = useRecommendedAnime(animeRecommendedView.inView || catalogInView);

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

  const catalogSources = [
    filmStatus,
    featured.status,
    popular.status,
    recommended.status,
    animeFeatured.status,
    animePopular.status,
    animeRecommended.status,
  ];
  const catalogError =
    filmError ??
    featured.error ??
    popular.error ??
    recommended.error ??
    animeFeatured.error ??
    animePopular.error ??
    animeRecommended.error;
  const catalogReady = catalogSources.every((value) => value === "ready");

  return (
    <main id="beranda" className="flex-1">
      {filmStatus === "ready" ? (
        <HeroSpotlight slides={catalog.heroSlides} />
      ) : filmStatus === "error" ? (
        <div className="flex items-center justify-center px-gutter-lg py-section">
          <div className="rounded-lg border border-border-subtle bg-surface-elevated px-gutter-lg py-16 text-center">
            <p className="font-headline text-headline-md text-on-surface">Gagal memuat film</p>
            <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted">{filmError}</p>
          </div>
        </div>
      ) : (
        <HeroSkeleton />
      )}

      <div className="mx-auto flex max-w-[1440px] flex-col gap-section px-gutter-lg py-section lg:px-page-margin">
        <LastWatchedShelf />

        {filmStatus === "ready" ? (
          <>
            <RankedShelf items={catalog.rankedTitles} />
            <PosterShelf
              id="film-pilihan"
              heading="Film Pilihan"
              category="FILM"
              items={catalog.filmShelf}
            />
          </>
        ) : (
          <>
            <ShelfSkeleton heading="Populer Minggu Ini" count={5} />
            <ShelfSkeleton heading="Film Pilihan" count={shelfSkeletonCount} />
          </>
        )}

        <ShelfSlot
          innerRef={seriesFeaturedView.ref}
          heading="Series Unggulan"
          status={featured.status}
          error={featured.error}
        >
          <PosterShelf
            id="series-unggulan"
            heading="Series Unggulan"
            category="SERIES"
            items={catalog.featuredShelf}
          />
        </ShelfSlot>

        <ShelfSlot
          innerRef={seriesPopularView.ref}
          heading="Series Populer"
          status={popular.status}
          error={popular.error}
        >
          <PosterShelf
            id="series-populer"
            heading="Series Populer"
            category="SERIES"
            items={catalog.popularShelf}
          />
        </ShelfSlot>

        <ShelfSlot
          innerRef={seriesRecommendedView.ref}
          heading="Series Rekomendasi"
          status={recommended.status}
          error={recommended.error}
        >
          <PosterShelf
            id="series-rekomendasi"
            heading="Series Rekomendasi"
            category="SERIES"
            items={catalog.recommendedShelf}
          />
        </ShelfSlot>

        <ShelfSlot
          innerRef={animeFeaturedView.ref}
          heading="Anime Terbaru"
          status={animeFeatured.status}
          error={animeFeatured.error}
        >
          <PosterShelf
            id="anime-terbaru"
            heading="Anime Terbaru"
            category="ANIME"
            items={catalog.animeFeaturedShelf}
          />
        </ShelfSlot>

        <ShelfSlot
          innerRef={animePopularView.ref}
          heading="Anime Populer"
          status={animePopular.status}
          error={animePopular.error}
        >
          <PosterShelf
            id="anime-populer"
            heading="Anime Populer"
            category="ANIME"
            items={catalog.animePopularShelf}
          />
        </ShelfSlot>

        <ShelfSlot
          innerRef={animeRecommendedView.ref}
          heading="Anime Rating Tinggi"
          status={animeRecommended.status}
          error={animeRecommended.error}
        >
          <PosterShelf
            id="anime-rating"
            heading="Anime Rating Tinggi"
            category="ANIME"
            items={catalog.animeRecommendedShelf}
          />
        </ShelfSlot>

        {filmStatus === "ready" ? <SpotlightRow items={catalog.spotlightTitles} /> : null}

        <div ref={catalogView.ref}>
          {catalogReady ? (
            <CatalogSection items={catalog.allTitles} />
          ) : catalogSources.includes("error") ? (
            <ShelfError heading="Jelajahi Semua Koleksi" message={catalogError} />
          ) : (
            <ShelfSkeleton heading="Jelajahi Semua Koleksi" count={shelfSkeletonCount} />
          )}
        </div>
      </div>
    </main>
  );
}

type ShelfSlotProps = {
  innerRef: RefObject<HTMLDivElement | null>;
  heading: string;
  status: "loading" | "ready" | "error";
  error: string | null;
  children: ReactNode;
};

function ShelfSlot({ innerRef, heading, status, error, children }: ShelfSlotProps) {
  return (
    <div ref={innerRef}>
      {status === "ready" ? (
        children
      ) : status === "error" ? (
        <ShelfError heading={heading} message={error} />
      ) : (
        <ShelfSkeleton heading={heading} count={shelfSkeletonCount} />
      )}
    </div>
  );
}

function ShelfError({ heading, message }: { heading: string; message: string | null }) {
  return (
    <section aria-label={heading}>
      <h2 className="mb-gutter-lg font-headline text-headline-lg text-on-surface">{heading}</h2>
      <div className="rounded-lg border border-border-subtle bg-surface-elevated px-gutter-lg py-10 text-center">
        <p className="font-body text-body-sm text-on-surface-muted">
          {message ?? "Gagal memuat bagian ini."}
        </p>
      </div>
    </section>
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

function HeroSkeleton() {
  return (
    <div
      aria-label="Memuat sorotan"
      aria-busy="true"
      className="relative h-[520px] w-full overflow-hidden border-b border-border-subtle bg-surface"
    >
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
  );
}
