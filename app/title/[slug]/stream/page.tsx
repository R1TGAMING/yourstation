import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { scrapeDetailBySlug } from "@/lib/lk21";
import { filmToTitle } from "@/lib/film";
import { ProviderHttpError } from "@/lib/scraper";
import { PosterShelf } from "@/components/poster-shelf";
import { FilmStreamSkeleton } from "@/components/film-stream-skeleton";
import { WatchTracker } from "@/components/watch-tracker";
import { categoryBadgeClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Tonton Film",
  robots: { index: false, follow: true },
};

const SLUG_PATTERN = /^[A-Za-z0-9-]+$/;

type FilmStreamContentProps = {
  slug: string;
  searchParams: Promise<{ server?: string | string[] }>;
};

async function FilmStreamContent({ slug, searchParams }: FilmStreamContentProps) {
  await connection();
  const params = await searchParams;
  const rawServer = Array.isArray(params.server)
    ? params.server[0]
    : params.server;
  const requestedIndex = Number.parseInt(rawServer ?? "0", 10);

  let detail;
  try {
    detail = await scrapeDetailBySlug(slug);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) notFound();
    throw error;
  }

  const servers = detail.streamingServers ?? [];
  if (servers.length === 0) notFound();

  const activeIndex =
    Number.isFinite(requestedIndex) &&
    requestedIndex >= 0 &&
    requestedIndex < servers.length
      ? requestedIndex
      : 0;
  const active = servers[activeIndex];
  const previous = servers[(activeIndex - 1 + servers.length) % servers.length];
  const next = servers[(activeIndex + 1) % servers.length];
  const meta = [
    detail.year ? String(detail.year) : null,
    detail.duration || null,
  ].filter((value): value is string => Boolean(value));
  const recommendedItems = Array.from(
    new Map(
      (detail.recommendations ?? [])
        .filter((item) => item.slug !== slug && item.poster)
        .map((item) => [item.slug, item]),
    ).values(),
  )
    .slice(0, 14)
    .map(filmToTitle);

  return (
    <main aria-label="Tonton Film" className="flex-1">
      <WatchTracker item={filmToTitle(detail)} />
      <div className="mx-auto flex max-w-[1200px] flex-col gap-gutter-xl px-gutter-lg py-gutter-xl lg:px-page-margin">
        <Link
          href={`/title/${encodeURIComponent(slug)}`}
          className="inline-flex w-fit items-center gap-gutter-xs rounded-full border border-border-subtle bg-surface-elevated px-3 py-1.5 font-label text-label-md text-on-surface-muted transition-colors duration-150 hover:border-border-strong hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          ← Kembali ke detail film
        </Link>

        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span
              className={`inline-flex items-center rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider ${categoryBadgeClass("FILM")}`}
            >
              FILM
            </span>
            {meta.map((value) => (
              <span
                key={value}
                className="font-label text-label-md tabular-nums text-on-surface-muted"
              >
                {value}
              </span>
            ))}
          </div>
          <h1 className="text-balance font-display text-display-hero-mobile text-on-surface lg:text-display-hero">
            {detail.title}
          </h1>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border-subtle bg-black">
          <iframe
            src={active.url}
            title={`Tonton ${detail.title} - ${active.name}`}
            className="absolute inset-0 h-full w-full border-0"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
          />
        </div>

        {servers.length > 1 ? (
          <nav
            aria-label="Navigasi stream"
            className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2"
          >
            <Link
              href={`/title/${encodeURIComponent(slug)}/stream?server=${(activeIndex - 1 + servers.length) % servers.length}`}
              className="flex items-center gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-left transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span aria-hidden="true" className="text-on-surface-muted">
                ←
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Stream Sebelumnya
                </span>
                <span className="font-label text-label-md text-on-surface">
                  {previous.name}
                </span>
              </span>
            </Link>
            <Link
              href={`/title/${encodeURIComponent(slug)}/stream?server=${(activeIndex + 1) % servers.length}`}
              className="flex items-center justify-end gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-4 py-3 text-right transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
                  Stream Berikutnya
                </span>
                <span className="font-label text-label-md text-on-surface">
                  {next.name}
                </span>
              </span>
              <span aria-hidden="true" className="text-on-surface-muted">
                →
              </span>
            </Link>
          </nav>
        ) : null}

        <section
          aria-labelledby="stream-url-heading"
          className="flex flex-col gap-gutter-md"
        >
          <h2
            id="stream-url-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            Server Streaming
          </h2>
          <ul className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
            {servers.map((server, index) => {
              const current = index === activeIndex;
              return (
                <li key={server.name}>
                  <Link
                    href={`/title/${encodeURIComponent(slug)}/stream?server=${index}`}
                    aria-current={current ? "true" : undefined}
                    className={`flex items-center rounded border px-3 py-2.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      current
                        ? "border-primary bg-surface-pill"
                        : "border-border-subtle bg-surface-elevated hover:border-border-strong hover:bg-surface-hover"
                    }`}
                  >
                    <span className="font-label text-label-md text-on-surface">
                      {server.name}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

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
            id="rekomendasi-film"
            heading="Rekomendasi Film"
            category="FILM"
            items={recommendedItems}
          />
        ) : null}
      </div>
    </main>
  );
}

export const instant = false;

export default async function FilmStreamPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ server?: string | string[] }>;
}) {
  const { slug } = await params;
  if (!SLUG_PATTERN.test(slug)) notFound();
  return (
    <Suspense fallback={<FilmStreamSkeleton />}>
      <FilmStreamContent slug={slug} searchParams={searchParams} />
    </Suspense>
  );
}
