"use client";

import { useEffect } from "react";
import type { Title } from "@/lib/catalog";
import {
  markEpisodeWatched,
  recordLastWatched,
  type EpisodeCategory,
} from "@/lib/watch-history";

type WatchTrackerProps = {
  item: Title;
  episode?: {
    category: EpisodeCategory;
    episodeSlug: string;
  };
};

export function WatchTracker({ item, episode }: WatchTrackerProps) {
  useEffect(() => {
    recordLastWatched(item);
    if (episode) {
      markEpisodeWatched(episode.category, item.slug, episode.episodeSlug);
    }
  }, [item, episode]);

  return null;
}
