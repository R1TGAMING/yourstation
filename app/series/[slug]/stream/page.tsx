import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import {
  getMovieBoxSeriesStream,
  type MovieBoxStream,
} from "@/lib/moviebox";
import { scrapeDetailBySlug } from "@/lib/lk21";
import { isTvSlug, resolveTvStreamServers, tvTmdbId } from "@/lib/moviestv";
import { seriesToTitle } from "@/lib/series";
import { ProviderHttpError } from "@/lib/scraper";
import { PosterShelf } from "@/components/poster-shelf";
import { FilmStreamSkeleton } from "@/components/film-stream-skeleton";
import { MovieBoxDashPlayer } from "@/components/moviebox-dash-player";
import { WatchTracker } from "@/components/watch-tracker";
import { categoryBadgeClass } from "@/lib/ui";
import { posterSrc } from "@/lib/poster";

export const metadata: Metadata = {
  title: "Tonton Series",
  robots: { index: false, follow: true },
};

const SLUG_PATTERN = /^[A-Za-z0-9-]+$/;

type SeriesStreamSearchParams = Promise<{
  season?: string | string[];
  episode?: string | string[];
  quality?: string | string[];
  server?: string | string[];
}>;

type SeriesStreamPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: SeriesStreamSearchParams;
};

type SeriesStreamContentProps = {
  slug: string;
  searchParams: SeriesStreamSearchParams;
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function captionLabel(caption: { lan: string; lanName: string }): string {
  if (caption.lan === "id" || caption.lan === "in_id") return "Indonesia";
  if (caption.lan === "en") return "Inggris";
  return caption.lanName;
}

function positiveInt(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function episodeHref(
  slug: string,
  season: number,
  episode: number,
  quality?: string,
  server?: number,
): string {
  const params = new URLSearchParams({
    season: String(season),
    episode: String(episode),
  });
  if (quality) params.set("quality", quality);
  if (server !== undefined) params.set("server", String(server));
  return `/series/${encodeURIComponent(slug)}/stream?${params}`;
}

/* ------------------------------------------------- MoviesTV (TV embed) path */

type TvEmbedEpisode = { season: number; number: number };

async function TvSeriesStreamContent({
  slug,
  searchParams,
}: SeriesStreamContentProps) {
  await connection();
  const params = await searchParams;

  let detail;
  try {
    detail = await scrapeDetailBySlug(slug);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) notFound();
    throw error;
  }

  const tmdbId = tvTmdbId(slug);
  if (!tmdbId) notFound();

  const episodes = [...detail.episodes].sort(
    (a, b) => a.season - b.season || a.number - b.number,
  );
  const requestedSeason = positiveInt(firstValue(params.season));
  const requestedEpisode = positiveInt(firstValue(params.episode));
  const active: TvEmbedEpisode =
    episodes.find(
      (item) => item.season === requestedSeason && item.number === requestedEpisode,
    ) ?? episodes[0] ?? { season: requestedSeason ?? 1, number: requestedEpisode ?? 1 };

  const season = active.season;
  const episode = active.number;

  const servers = resolveTvStreamServers(tmdbId, season, episode);
  const requestedServer = Number.parseInt(firstValue(params.server) ?? "0", 10);
  const activeIndex =
    Number.isFinite(requestedServer) &&
    requestedServer >= 0 &&
    requestedServer < servers.length
      ? requestedServer
      : 0;
  const server = servers[activeIndex];

  const currentIndex = episodes.findIndex(
    (item) => item.season === season && item.number === episode,
  );
  const previousEpisode = currentIndex > 0 ? episodes[currentIndex - 1] : null;
  const nextEpisode =
    currentIndex >= 0 && currentIndex < episodes.length - 1
      ? episodes[currentIndex + 1]
      : null;

  const recommendedItems = Array.from(
    new Map(
      (detail.recommendations ?? [])
        .filter((item) => item.slug !== slug && item.poster)
        .map((item) => [item.slug, item]),
    ).values(),
  )
    .slice(0, 14)
    .map(seriesToTitle);

  const seasonNumbers = [...new Set(episodes.map((item) => item.season))];
  const seasonEpisodes = episodes.filter((item) => item.season === season);

  return (
    <main aria-label="Tonton Series" className="flex-1">
      <WatchTracker
        item={seriesToTitle(detail)}
        episode={{ category: "SERIES", episodeSlug: `s${season}e${episode}` }}
      />
      <div className="mx-auto flex max-w-[1200px] flex-col gap-gutter-xl px-gutter-lg py-gutter-xl lg:px-page-margin">
        <Link
          href={`/title/${encodeURIComponent(slug)}`}
          className="inline-flex w-fit items-center gap-gutter-xs rounded-full border border-border-subtle bg-surface-elevated px-3 py-1.5 font-label text-label-md text-on-surface-muted transition-colors duration-150 hover:border-border-strong hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          ← Kembali ke detail series
        </Link>

        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span
              className={`inline-flex items-center rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider ${categoryBadgeClass("SERIES")}`}
            >
              SERIES
            </span>
            <span className="font-label text-label-md tabular-nums text-on-surface-muted">
              Season {season} • Episode {episode}
            </span>
            {detail.year ? (
              <span className="font-label text-label-md tabular-nums text-on-surface-muted">
                {detail.year}
              </span>
            ) : null}
          </div>
          <h1 className="text-balance font-display text-display-hero-mobile text-on-surface lg:text-display-hero">
            {detail.title}
          </h1>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border-subtle bg-black">
          <iframe
            key={server.url}
            src={server.url}
            title={`Tonton ${detail.title} Season ${season} Episode ${episode} - ${server.name}`}
            className="absolute inset-0 h-full w-full border-0"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
          />
        </div>

        <section
          aria-labelledby="server-heading"
          className="flex flex-col gap-gutter-md"
        >
          <h2
            id="server-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            Server Streaming
          </h2>
          <ul className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
            {servers.map((item, index) => {
              const current = index === activeIndex;
              return (
                <li key={item.name}>
                  <Link
                    href={episodeHref(slug, season, episode, undefined, index)}
                    aria-current={current ? "true" : undefined}
                    className={`flex items-center rounded border px-3 py-2.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      current
                        ? "border-primary bg-surface-pill"
                        : "border-border-subtle bg-surface-elevated hover:border-border-strong hover:bg-surface-hover"
                    }`}
                  >
                    <span className="font-label text-label-md text-on-surface">
                      {item.name}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {seasonNumbers.length > 0 ? (
          <section
            aria-labelledby="episode-heading"
            className="flex flex-col gap-gutter-md"
          >
            <h2
              id="episode-heading"
              className="font-headline text-headline-md text-on-surface"
            >
              Episode
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              {seasonNumbers.length > 1 ? (
                <div
                  className="flex flex-wrap items-center gap-gutter-xs"
                  role="group"
                  aria-label="Pilih season"
                >
                  {seasonNumbers.map((value) => {
                    const isActive = value === season;
                    return (
                      <Link
                        key={value}
                        href={episodeHref(slug, value, 1)}
                        aria-current={isActive ? "true" : undefined}
                        className={`rounded-full border px-3 py-1 font-label text-label-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isActive
                            ? "border-border-strong bg-surface-pill text-on-surface"
                            : "border-border-subtle bg-surface-elevated text-on-surface-muted hover:text-on-surface"
                        }`}
                      >
                        Season {value}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
              <ul className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-3 lg:grid-cols-4">
                {seasonEpisodes.map((item) => {
                  const isActive = item.number === episode;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={episodeHref(slug, item.season, item.number)}
                        aria-current={isActive ? "true" : undefined}
                        className={`flex items-center gap-gutter-sm rounded border px-3 py-2.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isActive
                            ? "border-primary bg-surface-pill"
                            : "border-border-subtle bg-surface-elevated hover:border-border-strong hover:bg-surface-hover"
                        }`}
                      >
                        <span className="min-w-0 flex-1 truncate font-label text-label-md text-on-surface">
                          Episode {item.number}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ) : null}

        {previousEpisode || nextEpisode ? (
          <nav
            aria-label="Navigasi episode"
            className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2"
          >
            {previousEpisode ? (
              <Link
                href={episodeHref(
                  slug,
                  previousEpisode.season,
                  previousEpisode.number,
                )}
                className="flex items-center gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-left transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span aria-hidden="true" className="text-on-surface-muted">
                  ←
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                    Episode Sebelumnya
                  </span>
                  <span className="font-label text-label-md text-on-surface">
                    Season {previousEpisode.season} • Episode{" "}
                    {previousEpisode.number}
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
                <span className="font-label text-label-md text-on-surface">
                  Episode Sebelumnya
                </span>
              </span>
            )}
            {nextEpisode ? (
              <Link
                href={episodeHref(slug, nextEpisode.season, nextEpisode.number)}
                className="flex items-center justify-end gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-right transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                    Episode Berikutnya
                  </span>
                  <span className="font-label text-label-md text-on-surface">
                    Season {nextEpisode.season} • Episode {nextEpisode.number}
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
                <span className="font-label text-label-md text-on-surface">
                  Episode Berikutnya
                </span>
                <span aria-hidden="true" className="text-on-surface-muted">
                  →
                </span>
              </span>
            )}
          </nav>
        ) : null}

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
            id="rekomendasi-series"
            heading="Rekomendasi Series"
            category="SERIES"
            items={recommendedItems}
          />
        ) : null}
      </div>
    </main>
  );
}

/* ----------------------------------------------------- MovieBox (DASH) path */

async function MovieBoxSeriesStreamContent({
  slug,
  searchParams,
}: SeriesStreamContentProps) {
  await connection();
  const params = await searchParams;

  let data;
  try {
    data = await getMovieBoxSeriesStream(
      slug,
      positiveInt(firstValue(params.season)),
      positiveInt(firstValue(params.episode)),
    );
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) notFound();
    throw error;
  }

  const { detail, season, episode, subjectId } = data;
  const sortedStreams: MovieBoxStream[] = [...data.streams].sort(
    (a, b) => Number(b.resolution) - Number(a.resolution),
  );
  const requestedQuality = firstValue(params.quality);
  const activeStream =
    sortedStreams.find((stream) => stream.resolution === requestedQuality) ??
    sortedStreams[0];

  const episodes = [...detail.episodes].sort(
    (a, b) => a.season - b.season || a.number - b.number,
  );
  const currentIndex = episodes.findIndex(
    (item) => item.season === season && item.number === episode,
  );
  const previousEpisode =
    currentIndex > 0 ? episodes[currentIndex - 1] : null;
  const nextEpisode =
    currentIndex >= 0 && currentIndex < episodes.length - 1
      ? episodes[currentIndex + 1]
      : null;

  const recommendedItems = Array.from(
    new Map(
      (detail.recommendations ?? [])
        .filter((item) => item.slug !== slug && item.poster)
        .map((item) => [item.slug, item]),
    ).values(),
  )
    .slice(0, 14)
    .map(seriesToTitle);

  const streamSrc = activeStream
    ? activeStream.source === "dash"
      ? `/api/series/moviebox/dash/${encodeURIComponent(subjectId)}/${encodeURIComponent(detail.slug)}/${season}/${episode}/${activeStream.resolution}/index_web.mpd`
      : `/api/series/moviebox/stream?${new URLSearchParams({
          subjectId,
          detailPath: detail.slug,
          se: String(season),
          ep: String(episode),
          res: activeStream.resolution,
        })}`
    : null;

  const captionTracks = data.captions.map((caption, index) => (
    <track
      key={caption.lan}
      kind="subtitles"
      label={captionLabel(caption)}
      srcLang={caption.lan === "in_id" ? "id" : caption.lan}
      default={index === 0}
      src={`/api/series/moviebox/caption?${new URLSearchParams({
        subjectId,
        detailPath: detail.slug,
        se: String(season),
        ep: String(episode),
        lang: caption.lan,
      })}`}
    />
  ));

  return (
    <main aria-label="Tonton Series" className="flex-1">
      <WatchTracker
        item={seriesToTitle(detail)}
        episode={{
          category: "SERIES",
          episodeSlug: `s${season}e${episode}`,
        }}
      />
      <div className="mx-auto flex max-w-[1200px] flex-col gap-gutter-xl px-gutter-lg py-gutter-xl lg:px-page-margin">
        <Link
          href={`/title/${encodeURIComponent(slug)}`}
          className="inline-flex w-fit items-center gap-gutter-xs rounded-full border border-border-subtle bg-surface-elevated px-3 py-1.5 font-label text-label-md text-on-surface-muted transition-colors duration-150 hover:border-border-strong hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          ← Kembali ke detail series
        </Link>

        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span
              className={`inline-flex items-center rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider ${categoryBadgeClass("SERIES")}`}
            >
              SERIES
            </span>
            <span className="font-label text-label-md tabular-nums text-on-surface-muted">
              Season {season} • Episode {episode}
            </span>
            {detail.year ? (
              <span className="font-label text-label-md tabular-nums text-on-surface-muted">
                {detail.year}
              </span>
            ) : null}
          </div>
          <h1 className="text-balance font-display text-display-hero-mobile text-on-surface lg:text-display-hero">
            {detail.title}
          </h1>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border-subtle bg-black">
          {streamSrc ? (
            activeStream?.source === "dash" ? (
              <MovieBoxDashPlayer
                key={streamSrc}
                src={streamSrc}
                poster={posterSrc(detail.poster) || undefined}
              >
                {captionTracks}
              </MovieBoxDashPlayer>
            ) : (
              <video
                key={streamSrc}
                controls
                playsInline
                preload="metadata"
                poster={posterSrc(detail.poster) || undefined}
                className="absolute inset-0 h-full w-full bg-black"
              >
                <source src={streamSrc} />
                {captionTracks}
              </video>
            )
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-gutter-lg text-center font-body text-body-md text-on-surface-muted">
              Stream belum tersedia untuk episode ini.
            </div>
          )}
        </div>

        {sortedStreams.length > 1 ? (
          <section
            aria-labelledby="kualitas-heading"
            className="flex flex-col gap-gutter-sm"
          >
            <h2
              id="kualitas-heading"
              className="font-headline text-headline-md text-on-surface"
            >
              Kualitas
            </h2>
            <ul className="flex flex-wrap gap-gutter-sm">
              {sortedStreams.map((stream) => {
                const current = stream.resolution === activeStream?.resolution;
                return (
                  <li key={stream.resolution}>
                    <Link
                      href={episodeHref(
                        slug,
                        season,
                        episode,
                        stream.resolution,
                      )}
                      aria-current={current ? "true" : undefined}
                      className={`flex items-center rounded border px-3 py-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        current
                          ? "border-primary bg-surface-pill"
                          : "border-border-subtle bg-surface-elevated hover:border-border-strong hover:bg-surface-hover"
                      }`}
                    >
                      <span className="font-label text-label-md text-on-surface tabular-nums">
                        {stream.resolution}p
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {previousEpisode || nextEpisode ? (
          <nav
            aria-label="Navigasi episode"
            className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2"
          >
            {previousEpisode ? (
              <Link
                href={episodeHref(
                  slug,
                  previousEpisode.season,
                  previousEpisode.number,
                )}
                className="flex items-center gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-left transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span aria-hidden="true" className="text-on-surface-muted">
                  ←
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                    Episode Sebelumnya
                  </span>
                  <span className="font-label text-label-md text-on-surface">
                    Season {previousEpisode.season} • Episode{" "}
                    {previousEpisode.number}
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
                <span className="font-label text-label-md text-on-surface">
                  Episode Sebelumnya
                </span>
              </span>
            )}
            {nextEpisode ? (
              <Link
                href={episodeHref(slug, nextEpisode.season, nextEpisode.number)}
                className="flex items-center justify-end gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-right transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                    Episode Berikutnya
                  </span>
                  <span className="font-label text-label-md text-on-surface">
                    Season {nextEpisode.season} • Episode {nextEpisode.number}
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
                <span className="font-label text-label-md text-on-surface">
                  Episode Berikutnya
                </span>
                <span aria-hidden="true" className="text-on-surface-muted">
                  →
                </span>
              </span>
            )}
          </nav>
        ) : null}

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
            id="rekomendasi-series"
            heading="Rekomendasi Series"
            category="SERIES"
            items={recommendedItems}
          />
        ) : null}
      </div>
    </main>
  );
}

export const instant = false;

export default async function SeriesStreamPage({
  params,
  searchParams,
}: SeriesStreamPageProps) {
  const { slug } = await params;
  if (!SLUG_PATTERN.test(slug)) notFound();
  return (
    <Suspense fallback={<FilmStreamSkeleton />}>
      {isTvSlug(slug) ? (
        <TvSeriesStreamContent slug={slug} searchParams={searchParams} />
      ) : (
        <MovieBoxSeriesStreamContent slug={slug} searchParams={searchParams} />
      )}
    </Suspense>
  );
}
