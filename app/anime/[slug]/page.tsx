import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import {
  isValidAnimeSlug,
  normalizeAnimeSlug,
  scrapeAnimeDetail,
} from "@/lib/samehadaku";
import { ProviderHttpError } from "@/lib/scraper";
import { PlayIcon } from "@/components/icons";
import { FilmDetailSkeleton } from "@/components/film-detail-skeleton";
import { animeEpisodePath } from "@/lib/anime";
import { categoryBadgeClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Detail Anime — YourStation",
};


type DetailPageProps = {
  slug: string;
};

function formatRating(rating: number | null): string {
  return rating === null ? "—" : rating.toFixed(1);
}

async function AnimeDetailContent({ slug }: DetailPageProps) {
  await connection();
  let detail;
  try {
    detail = await scrapeAnimeDetail(slug);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) notFound();
    throw error;
  }

  const meta = [
    detail.year ? String(detail.year) : null,
    detail.type || null,
    detail.status || null,
  ].filter((value): value is string => Boolean(value));
  const subtitle = [detail.studio, detail.season].filter(Boolean).join(" • ");

  return (
    <main aria-label="Detail Anime" className="flex-1">
      <div className="relative h-[360px] w-full overflow-hidden bg-surface">
        {detail.poster ? (
          <Image
            src={detail.poster}
            alt={`Latar atmosfer ${detail.title}`}
            fill
            priority
            sizes="100vw"
            className="scale-105 object-cover object-center opacity-45 blur-md"
          />
        ) : null}
        <div
          className="absolute inset-0 bg-linear-to-b from-surface/40 via-surface/80 to-surface"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 top-0 z-10 mx-auto max-w-[1200px] px-gutter-lg pt-gutter-xl lg:px-page-margin">
          <Link
            href="/"
            className="inline-flex items-center gap-gutter-xs rounded-full border border-border-subtle bg-surface-elevated/80 px-3 py-1.5 font-label text-label-md text-on-surface-muted backdrop-blur-sm transition-colors duration-150 hover:border-border-strong hover:text-on-surface"
          >
            ← Kembali ke Katalog
          </Link>
        </div>
      </div>

      <section className="relative z-10 mx-auto -mt-48 max-w-[1200px] px-gutter-lg pb-section lg:px-page-margin">
        <div className="flex flex-col items-start gap-gutter-xl md:flex-row lg:gap-section">
          <div className="w-56 shrink-0 md:w-[280px]">
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-border-subtle bg-surface-elevated">
              {detail.poster ? (
                <Image
                  src={detail.poster}
                  alt={`Poster ${detail.title}`}
                  fill
                  priority
                  sizes="(max-width: 768px) 224px, 280px"
                  className="object-cover"
                />
              ) : null}
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-gutter-xl">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <span
                className={`inline-flex items-center rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider ${categoryBadgeClass("ANIME")}`}
              >
                ANIME
              </span>
              {meta.map((value) => (
                <span key={value} className="flex items-center gap-gutter-md">
                  <span className="font-label text-label-md tabular-nums text-on-surface-muted">
                    {value}
                  </span>
                  <span className="text-on-surface-subtle" aria-hidden="true">
                    •
                  </span>
                </span>
              ))}
              <span className="inline-flex items-center gap-1 font-label text-label-md tabular-nums text-on-surface">
                <span className="text-rating-gold" aria-hidden="true">
                  ★
                </span>
                <span>{formatRating(detail.rating)}</span>
              </span>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <h1 className="text-balance font-display text-display-hero-mobile text-on-surface lg:text-display-hero">
                {detail.title}
              </h1>
              {subtitle ? (
                <p className="font-headline text-headline-md text-on-surface-muted">
                  {subtitle}
                </p>
              ) : null}
            </div>

            {detail.genres.length > 0 ? (
              <div
                className="flex flex-wrap items-center gap-gutter-sm"
                aria-label="Genre"
              >
                {detail.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-border-subtle bg-surface-elevated px-3 py-1 font-label text-label-md text-on-surface"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="flex max-w-prose flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">
                Sinopsis
              </h2>
              <p className="whitespace-pre-line text-pretty font-body text-body-md text-on-surface-muted">
                {detail.synopsis || "Sinopsis belum tersedia."}
              </p>
            </div>

            <dl className="grid max-w-prose grid-cols-1 gap-gutter-sm font-body text-body-sm text-on-surface-muted sm:grid-cols-2">
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Studio
                </dt>
                <dd>{detail.studio || "—"}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Musim
                </dt>
                <dd>{detail.season || "—"}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Status
                </dt>
                <dd>{detail.status || "—"}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Tipe
                </dt>
                <dd>{detail.type || "—"}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Rilis
                </dt>
                <dd>{detail.releaseDate || "—"}</dd>
              </div>
            </dl>

            {detail.episodes.length > 0 ? (
              <div id="daftar-episode" className="flex scroll-mt-24 flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Daftar Episode
                </h2>
                <ul
                  className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-3 lg:grid-cols-4"
                  aria-label="Daftar episode"
                >
                  {[...detail.episodes]
                    .sort((a, b) => b.number - a.number)
                    .map((episode) => (
                      <li key={episode.slug}>
                        <Link
                          href={animeEpisodePath(detail.slug, episode.slug)}
                          title={episode.title}
                          className="group flex w-full items-center gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-3 py-2.5 text-on-surface-muted transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <PlayIcon className="h-4 w-4 shrink-0" />
                          <span className="min-w-0 flex-1 truncate font-label text-label-md text-on-surface">
                            Episode {episode.number}
                          </span>
                          <span
                            className="font-label text-label-sm text-on-surface-subtle transition-colors duration-150 group-hover:text-on-surface"
                            aria-hidden="true"
                          >
                            →
                          </span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md pt-gutter-sm">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Tonton di Platform Resmi
                </h2>
                <a
                  href={detail.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-wrap items-center justify-between gap-gutter-md rounded border border-border-subtle bg-surface-elevated px-gutter-xl py-gutter-lg transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-nowrap"
                >
                  <div className="flex items-center gap-gutter-md">
                    <PlayIcon className="h-5 w-5 text-on-surface" />
                    <span className="font-label text-label-lg text-on-surface">
                      Streaming via Samehadaku
                    </span>
                  </div>
                  <span className="ml-gutter-xs font-label text-label-md text-on-surface-muted transition-transform duration-150 group-hover:text-on-surface">
                    Buka ↗
                  </span>
                </a>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

export const instant = false;

export default async function AnimePage({ params }: PageProps<"/anime/[slug]">) {
  const slug = normalizeAnimeSlug((await params).slug);
  if (!isValidAnimeSlug(slug)) notFound();
  return (
    <Suspense fallback={<FilmDetailSkeleton />}>
      <AnimeDetailContent slug={slug} />
    </Suspense>
  );
}
