import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { scrapeDetailBySlug } from "@/lib/lk21";
import { filmToTitle } from "@/lib/film";
import { seriesToTitle } from "@/lib/series";
import { ProviderHttpError } from "@/lib/scraper";
import { PlayIcon } from "@/components/icons";
import { FilmDetailSkeleton } from "@/components/film-detail-skeleton";
import { EpisodePicker } from "@/components/episode-picker";
import { TrackedExternalLink } from "@/components/tracked-external-link";
import { categoryBadgeClass } from "@/lib/ui";
import { posterSrc } from "@/lib/poster";

export const metadata: Metadata = {
  title: "Detail Tayangan — YourStation",
};

const SLUG_PATTERN = /^[A-Za-z0-9-]+$/;

type DetailPageProps = {
  slug: string;
};

function formatRating(rating: number | null): string {
  return rating === null ? "—" : rating.toFixed(1);
}

function formatVotes(votes: number | null): string {
  return votes === null ? "—" : votes.toLocaleString("id-ID");
}

async function FilmDetailContent({ slug }: DetailPageProps) {
  await connection();

  let detail;
  try {
    detail = await scrapeDetailBySlug(slug);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) notFound();
    throw error;
  }

  const meta = [
    detail.year ? String(detail.year) : null,
    detail.quality || null,
    detail.duration || null,
  ].filter((value): value is string => Boolean(value));
  const subtitle = [detail.country, detail.ratingAge].filter(Boolean).join(" • ");

  return (
    <main aria-label="Detail Tayangan" className="flex-1">
      <div className="relative h-[360px] w-full overflow-hidden bg-surface">
        {detail.poster ? (
          <Image
            src={posterSrc(detail.poster)}
            alt={`Latar atmosfer ${detail.title}`}
            fill
            priority
            unoptimized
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
                  src={posterSrc(detail.poster)}
                  alt={`Poster ${detail.title}`}
                  fill
                  priority
                  unoptimized
                  sizes="(max-width: 768px) 224px, 280px"
                  className="object-cover"
                />
              ) : null}
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-gutter-xl">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <span
                className={`inline-flex items-center rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider ${categoryBadgeClass(detail.kind)}`}
              >
                {detail.kind}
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
              <div className="flex flex-wrap items-center gap-gutter-sm" aria-label="Genre">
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
              <h2 className="font-headline text-headline-md text-on-surface">Sinopsis</h2>
              <p className="whitespace-pre-line text-pretty font-body text-body-md text-on-surface-muted">
                {detail.synopsis || "Sinopsis belum tersedia."}
              </p>
            </div>

            <dl className="grid max-w-prose grid-cols-1 gap-gutter-sm font-body text-body-sm text-on-surface-muted sm:grid-cols-2">
              {detail.directors.length > 0 ? (
                <div>
                  <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                    Sutradara
                  </dt>
                  <dd>{detail.directors.join(", ")}</dd>
                </div>
              ) : null}
              {detail.cast.length > 0 ? (
                <div>
                  <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                    Pemain
                  </dt>
                  <dd>{detail.cast.join(", ")}</dd>
                </div>
              ) : null}
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Negara
                </dt>
                <dd>{detail.country || "—"}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Votes
                </dt>
                <dd>{formatVotes(detail.votes)}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Rilis
                </dt>
                <dd>{detail.releaseDate || "—"}</dd>
              </div>
            </dl>

            {detail.providers?.length ? (
              <div className="flex flex-col gap-gutter-md pt-gutter-sm">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Tonton di Platform Resmi
                </h2>
                <div className="flex flex-col gap-gutter-sm">
                  {detail.providers.map((providerLink) => {
                    const content = (
                      <>
                        <div className="flex min-w-0 items-center gap-gutter-md">
                          <PlayIcon className="h-5 w-5 shrink-0 text-on-surface" />
                          <span className="font-label text-label-lg text-on-surface">
                            Streaming via {providerLink.name}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-gutter-sm">
                          <span className="rounded-full border border-accent-free/30 bg-accent-free/15 px-2.5 py-0.5 font-label text-label-sm text-accent-free">
                            Gratis
                          </span>
                          {detail.quality ? (
                            <span className="rounded-full border border-border-strong bg-surface-pill px-2.5 py-0.5 font-label text-label-sm text-on-surface">
                              {detail.quality}
                            </span>
                          ) : null}
                          <span className="ml-gutter-xs font-label text-label-md text-on-surface-muted transition-transform duration-150 group-hover:text-on-surface">
                            Buka ↗
                          </span>
                        </div>
                      </>
                    );
                    const className =
                      "group flex flex-wrap items-center justify-between gap-gutter-md rounded border border-border-subtle bg-surface-elevated px-gutter-xl py-gutter-lg transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-nowrap";
                    return providerLink.external ? (
                      <TrackedExternalLink
                        key={providerLink.name}
                        href={providerLink.url}
                        item={{ ...filmToTitle(detail), platform: providerLink.name }}
                        className={className}
                      >
                        {content}
                      </TrackedExternalLink>
                    ) : (
                      <Link
                        key={providerLink.name}
                        href={providerLink.url}
                        className={className}
                      >
                        {content}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : detail.episodes.length > 0 ? (
              <EpisodePicker
                episodes={detail.episodes}
                category="SERIES"
                item={seriesToTitle(detail)}
              />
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
                  <div className="flex min-w-0 items-center gap-gutter-md">
                    <PlayIcon className="h-5 w-5 shrink-0 text-on-surface" />
                    <span className="font-label text-label-lg text-on-surface">
                      Streaming di Platform Resmi
                    </span>
                  </div>
                  <span className="ml-gutter-xs shrink-0 font-label text-label-md text-on-surface-muted transition-transform duration-150 group-hover:text-on-surface">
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

export default async function TitlePage({ params }: PageProps<"/title/[slug]">) {
  const { slug } = await params;
  if (!SLUG_PATTERN.test(slug)) notFound();
  return (
    <Suspense fallback={<FilmDetailSkeleton />}>
      <FilmDetailContent slug={slug} />
    </Suspense>
  );
}
