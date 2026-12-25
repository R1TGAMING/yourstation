import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import {
  animeDetailPath,
  animeEpisodePath,
  animeToTitle,
  type Anime,
  type AnimeDetail,
  type AnimeEpisodeStream,
} from "@/lib/anime";
import {
  isValidAnimeSlug,
  normalizeAnimeSlug,
  scrapeAnimeDetail,
  scrapeAnimeEpisode,
  scrapeRecommendedAnime,
} from "@/lib/samehadaku";
import { ProviderHttpError } from "@/lib/scraper";
import { AnimeEpisodeSkeleton } from "@/components/anime-episode-skeleton";
import { PosterShelf } from "@/components/poster-shelf";
import { WatchTracker } from "@/components/watch-tracker";
import { categoryBadgeClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Tonton Anime",
  robots: { index: false, follow: true },
};

type EpisodePageContentProps = {
  animeSlug: string;
  episodeSlug: string;
};

async function AnimeEpisodeContent({
  animeSlug,
  episodeSlug,
}: EpisodePageContentProps) {
  await connection();

  let detail: AnimeDetail;
  let stream: AnimeEpisodeStream;
  let recommended: Anime[];
  try {
    [detail, stream, recommended] = await Promise.all([
      scrapeAnimeDetail(animeSlug),
      scrapeAnimeEpisode(episodeSlug),
      scrapeRecommendedAnime().catch(() => []),
    ]);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) notFound();
    throw error;
  }

  if (stream.animeSlug && stream.animeSlug !== animeSlug) notFound();

  const episodes = [...detail.episodes].sort((a, b) => a.number - b.number);
  let currentIndex = episodes.findIndex((item) => item.slug === episodeSlug);
  if (currentIndex === -1 && stream.episode !== null) {
    currentIndex = episodes.findIndex((item) => item.number === stream.episode);
  }
  const currentEpisode = currentIndex >= 0 ? episodes[currentIndex] : undefined;
  const previousEpisode = currentIndex > 0 ? episodes[currentIndex - 1] : null;
  const nextEpisode =
    currentIndex >= 0 && currentIndex < episodes.length - 1
      ? episodes[currentIndex + 1]
      : null;
  const episodeNumber = stream.episode ?? currentEpisode?.number ?? null;
  const watchedEpisodeSlug = currentEpisode?.slug ?? episodeSlug;

  const recommendedItems = Array.from(
    new Map(
      recommended
        .filter((item) => item.slug !== animeSlug)
        .map((item) => [item.slug, item]),
    ).values(),
  )
    .slice(0, 14)
    .map(animeToTitle);

  return (
    <main aria-label="Tonton Anime" className="flex-1">
      <WatchTracker
        item={animeToTitle(detail)}
        episode={{ category: "ANIME", episodeSlug: watchedEpisodeSlug }}
      />
      <div className="mx-auto flex max-w-[1200px] flex-col gap-gutter-xl px-gutter-lg py-gutter-xl lg:px-page-margin">
        <Link
          href={`${animeDetailPath(detail.slug)}#daftar-episode`}
          className="inline-flex w-fit items-center gap-gutter-xs rounded-full border border-border-subtle bg-surface-elevated px-3 py-1.5 font-label text-label-md text-on-surface-muted transition-colors duration-150 hover:border-border-strong hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          ← Kembali ke daftar episode
        </Link>

        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span
              className={`inline-flex items-center rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider ${categoryBadgeClass("ANIME")}`}
            >
              ANIME
            </span>
            {episodeNumber !== null ? (
              <span className="font-label text-label-md tabular-nums text-on-surface-muted">
                Episode {episodeNumber}
              </span>
            ) : null}
            {currentEpisode?.date ? (
              <span className="font-label text-label-md text-on-surface-subtle">
                {currentEpisode.date}
              </span>
            ) : null}
          </div>
          <h1 className="text-balance font-display text-display-hero-mobile text-on-surface lg:text-display-hero">
            {detail.title}
          </h1>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border-subtle bg-black">
          <iframe
            src={stream.embedUrl}
            title={
              stream.title ||
              `${detail.title}${episodeNumber !== null ? ` Episode ${episodeNumber}` : ""}`
            }
            className="absolute inset-0 h-full w-full border-0"
            sandbox="allow-scripts allow-pointer-lock allow-forms allow-same-origin"
            allowFullScreen
          />
        </div>

        <nav
          aria-label="Navigasi episode"
          className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2"
        >
          {previousEpisode ? (
            <Link
              href={animeEpisodePath(detail.slug, previousEpisode.slug)}
              className="flex items-center gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-left transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span aria-hidden="true" className="text-on-surface-muted">
                ←
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Episode Sebelumnya
                </span>
                <span className="font-label text-label-md text-on-surface">
                  Episode {previousEpisode.number}
                </span>
              </span>
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="flex items-center gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-left opacity-40"
            >
              <span aria-hidden="true" className="text-on-surface-muted">
                ←
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Episode Sebelumnya
                </span>
                <span className="font-label text-label-md text-on-surface">
                  Tidak tersedia
                </span>
              </span>
            </span>
          )}

          {nextEpisode ? (
            <Link
              href={animeEpisodePath(detail.slug, nextEpisode.slug)}
              className="flex items-center justify-end gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-right transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Episode Berikutnya
                </span>
                <span className="font-label text-label-md text-on-surface">
                  Episode {nextEpisode.number}
                </span>
              </span>
              <span aria-hidden="true" className="text-on-surface-muted">
                →
              </span>
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="flex items-center justify-end gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-right opacity-40"
            >
              <span className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Episode Berikutnya
                </span>
                <span className="font-label text-label-md text-on-surface">
                  Tidak tersedia
                </span>
              </span>
              <span aria-hidden="true" className="text-on-surface-muted">
                →
              </span>
            </span>
          )}
        </nav>

        <section
          aria-labelledby="deskripsi-heading"
          className="flex max-w-prose flex-col gap-gutter-sm"
        >
          <h2
            id="deskripsi-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            Deskripsi
          </h2>
          <p className="whitespace-pre-line text-pretty font-body text-body-md text-on-surface-muted">
            {detail.synopsis || "Deskripsi belum tersedia."}
          </p>
        </section>

        {recommendedItems.length > 0 ? (
          <PosterShelf
            id="rekomendasi-anime"
            heading="Rekomendasi Anime"
            category="ANIME"
            items={recommendedItems}
          />
        ) : null}
      </div>
    </main>
  );
}

export const instant = false;

export default async function AnimeEpisodePage({
  params,
}: PageProps<"/anime/[slug]/episode/[episode]">) {
  const { slug, episode } = await params;
  const animeSlug = normalizeAnimeSlug(slug);
  const episodeSlug = normalizeAnimeSlug(episode);
  if (!isValidAnimeSlug(animeSlug) || !isValidAnimeSlug(episodeSlug)) notFound();

  return (
    <Suspense fallback={<AnimeEpisodeSkeleton />}>
      <AnimeEpisodeContent
        animeSlug={animeSlug}
        episodeSlug={episodeSlug}
      />
    </Suspense>
  );
}
