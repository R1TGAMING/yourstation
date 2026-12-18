"use client";

import { useMemo } from "react";
import { CatalogSection } from "@/components/catalog-section";
import { HeroSpotlight } from "@/components/hero-spotlight";
import { PosterShelf } from "@/components/poster-shelf";
import { RankedShelf } from "@/components/ranked-shelf";
import { SpotlightRow } from "@/components/spotlight-row";
import { seedTitles, titlesByCategory } from "@/lib/catalog";

import { buildHeroSlides, filmToTitle } from "@/lib/film";
import { seriesToTitle } from "@/lib/series";
import { useFilms, useSeries } from "@/hooks/use-catalog";

export function HomeContent() {
  const {
    films,
    status: filmStatus,
    error: filmError,
  } = useFilms();
  const {
    series,
    status: seriesStatus,
    error: seriesError,
  } = useSeries();

  const status =
    filmStatus === "loading" || seriesStatus === "loading"
      ? "loading"
      : filmStatus === "error" || seriesStatus === "error"
        ? "error"
        : "ready";
  const error = filmError ?? seriesError;

  const catalog = useMemo(() => {
    const filmTitles = films
      .map(filmToTitle)
      .sort((a, b) => b.rating - a.rating);
    const seriesTitles = series.map(seriesToTitle);

    return {
      heroSlides: buildHeroSlides(filmTitles),
      rankedTitles: filmTitles.slice(0, 5),
      filmShelf: filmTitles.slice(0, 14),
      seriesShelf: seriesTitles.slice(0, 14),
      spotlightTitles: filmTitles.slice(0, 3),
      allTitles: [...filmTitles, ...seriesTitles, ...seedTitles],
    };
  }, [films, series]);

  if (status === "loading") {
    return (
      <main id="beranda" className="flex flex-1 items-center justify-center px-gutter-lg py-section">
        <p className="font-body text-body-sm text-on-surface-muted">Memuat katalog…</p>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main id="beranda" className="flex flex-1 items-center justify-center px-gutter-lg py-section">
        <div className="rounded-lg border border-border-subtle bg-surface-elevated px-gutter-lg py-16 text-center">
          <p className="font-headline text-headline-md text-on-surface">
            {filmError ? "Gagal memuat film" : "Gagal memuat series"}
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
        <PosterShelf
          id="series-terbaru"
          heading="Series Terbaru"
          category="SERIES"
          items={catalog.seriesShelf}
        />
        <PosterShelf
          id="anime-populer"
          heading="Anime Populer"
          category="ANIME"
          items={titlesByCategory("ANIME")}
        />
        <SpotlightRow items={catalog.spotlightTitles} />
        <CatalogSection items={catalog.allTitles} />
      </div>
    </main>
  );
}
