"use client";

import Link from "next/link";
import { PlayIcon } from "@/components/icons";
import { animeEpisodePath, type AnimeEpisode } from "@/lib/anime";
import type { Title } from "@/lib/catalog";
import { markEpisodeWatched, useWatchedEpisodes } from "@/lib/watch-history";

type AnimeEpisodeListProps = {
  anime: Title;
  episodes: AnimeEpisode[];
};

export function AnimeEpisodeList({ anime, episodes }: AnimeEpisodeListProps) {
  const watched = useWatchedEpisodes("ANIME", anime.slug);
  const sorted = [...episodes].sort((a, b) => b.number - a.number);

  return (
    <ul
      className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-3 lg:grid-cols-4"
      aria-label="Daftar episode"
    >
      {sorted.map((episode) => {
        const isWatched = watched.has(episode.slug);
        return (
          <li key={episode.slug}>
            <Link
              href={animeEpisodePath(anime.slug, episode.slug)}
              title={episode.title}
              onClick={() => markEpisodeWatched("ANIME", anime.slug, episode.slug)}
              className={`group flex w-full items-center gap-gutter-sm rounded border border-border-subtle px-3 py-2.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isWatched
                  ? "bg-surface-elevated/50 text-on-surface-muted opacity-60 hover:opacity-80"
                  : "bg-surface-elevated text-on-surface-muted hover:border-border-strong hover:bg-surface-hover hover:text-on-surface"
              }`}
            >
              <PlayIcon className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate font-label text-label-md text-on-surface">
                Episode {episode.number}
              </span>
              {isWatched ? <span className="sr-only">, sudah ditonton</span> : null}
              <span
                className="font-label text-label-sm text-on-surface-subtle transition-colors duration-150 group-hover:text-on-surface"
                aria-hidden="true"
              >
                →
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
