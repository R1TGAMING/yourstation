"use client";

import { useEffect, useState } from "react";
import type { Category, Title } from "@/lib/catalog";

const LAST_WATCHED_KEY = "yourstation:last-watched";
const WATCHED_EPISODES_KEY = "yourstation:watched-episodes";
const WATCH_HISTORY_EVENT = "yourstation:watch-history";
const MAX_LAST_WATCHED = 14;

export type EpisodeCategory = Extract<Category, "ANIME" | "SERIES">;

const fallbackPlatform: Record<Category, string> = {
  FILM: "MoviesTV",
  SERIES: "MovieBox HD",
  ANIME: "Samehadaku",
};

function isCategory(value: unknown): value is Category {
  return value === "FILM" || value === "SERIES" || value === "ANIME";
}

function parseTitle(value: unknown): Title | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<Title>;
  if (
    typeof item.slug !== "string" ||
    typeof item.title !== "string" ||
    typeof item.poster !== "string" ||
    !item.poster ||
    !isCategory(item.category)
  ) {
    return null;
  }

  return {
    slug: item.slug,
    title: item.title,
    category: item.category,
    year: typeof item.year === "number" ? item.year : 0,
    rating: typeof item.rating === "number" ? item.rating : 0,
    platform:
      typeof item.platform === "string" && item.platform
        ? item.platform
        : fallbackPlatform[item.category],
    access: item.access === "Langganan" ? "Langganan" : "Gratis",
    synopsis: typeof item.synopsis === "string" ? item.synopsis : "",
    poster: item.poster,
  };
}

function readLastWatched(): Title[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LAST_WATCHED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .map(parseTitle)
      .filter((item): item is Title => {
        if (!item) return false;
        const key = `${item.category}:${item.slug}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  } catch {
    return [];
  }
}

function readWatchedEpisodes(): Record<string, string[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(WATCHED_EPISODES_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: Record<string, string[]> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!Array.isArray(value)) continue;
      result[key] = value.filter((episode): episode is string => typeof episode === "string");
    }
    return result;
  } catch {
    return {};
  }
}

function episodeGroupKey(category: EpisodeCategory, slug: string): string {
  return `${category}:${slug}`;
}

function notifyHistoryChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(WATCH_HISTORY_EVENT));
}

export function recordLastWatched(item: Title) {
  if (typeof window === "undefined") return;
  const next = [
    item,
    ...readLastWatched().filter(
      (existing) =>
        existing.category !== item.category || existing.slug !== item.slug,
    ),
  ].slice(0, MAX_LAST_WATCHED);
  try {
    window.localStorage.setItem(LAST_WATCHED_KEY, JSON.stringify(next));
    notifyHistoryChanged();
  } catch {
    // localStorage can be unavailable (private mode/quota); history is optional.
  }
}

export function markEpisodeWatched(
  category: EpisodeCategory,
  slug: string,
  episodeSlug: string,
) {
  if (typeof window === "undefined") return;
  const map = readWatchedEpisodes();
  const key = episodeGroupKey(category, slug);
  const episodes = map[key] ?? [];
  if (episodes.includes(episodeSlug)) return;
  map[key] = [...episodes, episodeSlug];
  try {
    window.localStorage.setItem(WATCHED_EPISODES_KEY, JSON.stringify(map));
    notifyHistoryChanged();
  } catch {
    // localStorage can be unavailable (private mode/quota); history is optional.
  }
}

function subscribeHistory(callback: () => void) {
  window.addEventListener(WATCH_HISTORY_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(WATCH_HISTORY_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useLastWatched(): Title[] {
  const [items, setItems] = useState<Title[]>([]);

  useEffect(() => {
    const sync = () => setItems(readLastWatched());
    sync();
    return subscribeHistory(sync);
  }, []);

  return items;
}

export function useWatchedEpisodes(
  category: EpisodeCategory,
  slug: string,
): Set<string> {
  const [watched, setWatched] = useState<Set<string>>(new Set());

  useEffect(() => {
    const sync = () =>
      setWatched(
        new Set(readWatchedEpisodes()[episodeGroupKey(category, slug)] ?? []),
      );
    sync();
    return subscribeHistory(sync);
  }, [category, slug]);

  return watched;
}
