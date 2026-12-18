"use client";

import { useMemo, useState } from "react";
import { PlayIcon } from "@/components/icons";
import type { Episode } from "@/lib/film";

type EpisodePickerProps = {
  episodes: Episode[];
};

export function EpisodePicker({ episodes }: EpisodePickerProps) {
  const seasons = useMemo(
    () => [...new Set(episodes.map((episode) => episode.season))].sort((a, b) => a - b),
    [episodes],
  );
  const [season, setSeason] = useState(seasons[0] ?? 0);
  const current = episodes.filter((episode) => episode.season === season);

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <h2 className="font-headline text-headline-md text-on-surface">Episode</h2>
        {seasons.length > 1 ? (
          <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="Pilih season">
            {seasons.map((value) => {
              const active = value === season;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSeason(value)}
                  className={`rounded-full border px-3 py-1 font-label text-label-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? "border-border-strong bg-surface-pill text-on-surface"
                      : "border-border-subtle bg-surface-elevated text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  Season {value}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <ul className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-3 lg:grid-cols-4" aria-label={`Episode season ${season}`}>
        {current.map((episode) => (
          <li key={episode.slug}>
            <a
              href={episode.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-gutter-sm rounded border border-border-subtle bg-surface-elevated px-3 py-2.5 transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <PlayIcon className="h-4 w-4 shrink-0 text-on-surface-muted" />
              <span className="min-w-0 flex-1 truncate font-label text-label-md text-on-surface">
                Episode {episode.number}
              </span>
              <span className="font-label text-label-sm text-on-surface-subtle transition-transform duration-150 group-hover:text-on-surface">
                ↗
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
