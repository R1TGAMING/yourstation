import {
  animeShelf,
  filmShelf,
  heroSlides,
  rankedTitles,
  seriesShelf,
  spotlightTitles,
  titles,
} from "@/lib/catalog";
import { CatalogSection } from "@/components/catalog-section";
import { HeroSpotlight } from "@/components/hero-spotlight";
import { PosterShelf } from "@/components/poster-shelf";
import { RankedShelf } from "@/components/ranked-shelf";
import { SpotlightRow } from "@/components/spotlight-row";

export default function Home() {
  return (
    <main id="beranda" className="flex-1">
      <HeroSpotlight slides={heroSlides} />
      <div className="mx-auto flex max-w-[1440px] flex-col gap-section px-gutter-lg py-section lg:px-page-margin">
        <RankedShelf items={rankedTitles} />
        <PosterShelf id="film-pilihan" heading="Film Pilihan" category="FILM" items={filmShelf} />
        <PosterShelf id="series-terbaru" heading="Series Terbaru" category="SERIES" items={seriesShelf} />
        <PosterShelf id="anime-populer" heading="Anime Populer" category="ANIME" items={animeShelf} />
        <SpotlightRow items={spotlightTitles} />
        <CatalogSection items={titles} />
      </div>
    </main>
  );
}
