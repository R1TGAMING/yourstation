"use client";

import { useEffect, useState } from "react";
import {
  fetchAnime,
  fetchFeaturedAnime,
  fetchPopularAnime,
  fetchRecommendedAnime,
  searchAnime,
  type Anime,
} from "@/lib/anime";
import { fetchFilms, searchFilms, type Film } from "@/lib/film";
import {
  fetchFeaturedSeries,
  fetchPopularSeries,
  fetchRecommendedSeries,
  fetchSeries,
  searchSeries,
  type Series,
} from "@/lib/series";

type MediaListState<T> =
  | { status: "loading"; items: T[]; error: null }
  | { status: "ready"; items: T[]; error: null }
  | { status: "error"; items: T[]; error: string };

function useMediaList<T>(
  load: () => Promise<T[]>,
  enabled: boolean,
  fallbackMessage: string,
): MediaListState<T> {
  const [state, setState] = useState<MediaListState<T>>({
    status: "loading",
    items: [],
    error: null,
  });

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    load()
      .then((items) => {
        if (active) setState({ status: "ready", items, error: null });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const message =
          cause instanceof Error ? cause.message : fallbackMessage;
        setState({ status: "error", items: [], error: message });
      });

    return () => {
      active = false;
    };
  }, [load, enabled, fallbackMessage]);

  return state;
}

export function useFilms(enabled = true) {
  const { status, items, error } = useMediaList(
    fetchFilms,
    enabled,
    "Gagal mengambil daftar film",
  );
  return { status, films: items, error };
}

export function useSeries(enabled = true) {
  const { status, items, error } = useMediaList(
    fetchSeries,
    enabled,
    "Gagal mengambil daftar series",
  );
  return { status, series: items, error };
}

export function useFeaturedSeries(enabled = true) {
  const { status, items, error } = useMediaList(
    fetchFeaturedSeries,
    enabled,
    "Gagal mengambil series unggulan",
  );
  return { status, series: items, error };
}

export function usePopularSeries(enabled = true) {
  const { status, items, error } = useMediaList(
    fetchPopularSeries,
    enabled,
    "Gagal mengambil series populer",
  );
  return { status, series: items, error };
}

export function useRecommendedSeries(enabled = true) {
  const { status, items, error } = useMediaList(
    fetchRecommendedSeries,
    enabled,
    "Gagal mengambil rekomendasi series",
  );
  return { status, series: items, error };
}

export function useAnime(enabled = true) {
  const { status, items, error } = useMediaList(
    fetchAnime,
    enabled,
    "Gagal mengambil daftar anime",
  );
  return { status, anime: items, error };
}

export function useFeaturedAnime(enabled = true) {
  const { status, items, error } = useMediaList(
    fetchFeaturedAnime,
    enabled,
    "Gagal mengambil anime unggulan",
  );
  return { status, anime: items, error };
}

export function usePopularAnime(enabled = true) {
  const { status, items, error } = useMediaList(
    fetchPopularAnime,
    enabled,
    "Gagal mengambil anime populer",
  );
  return { status, anime: items, error };
}

export function useRecommendedAnime(enabled = true) {
  const { status, items, error } = useMediaList(
    fetchRecommendedAnime,
    enabled,
    "Gagal mengambil rekomendasi anime",
  );
  return { status, anime: items, error };
}

type MediaSearchResult<T> = { items: T[]; page: number; totalPages: number };

type MediaSearchFn<T> = (
  query: string,
  page: number,
  signal: AbortSignal,
) => Promise<MediaSearchResult<T>>;

type MediaSearchSnapshot<T> =
  | { status: "idle"; items: T[]; page: number; totalPages: number; error: null }
  | { status: "loading"; items: T[]; page: number; totalPages: number; error: null }
  | { status: "ready"; items: T[]; page: number; totalPages: number; error: null }
  | { status: "error"; items: T[]; page: number; totalPages: number; error: string };

async function searchFilmMedia(
  query: string,
  page: number,
  signal: AbortSignal,
): Promise<MediaSearchResult<Film>> {
  const result = await searchFilms(query, page, signal);
  return { items: result.films, page: result.page, totalPages: result.totalPages };
}

async function searchSeriesMedia(
  query: string,
  page: number,
  signal: AbortSignal,
): Promise<MediaSearchResult<Series>> {
  const result = await searchSeries(query, page, signal);
  return {
    items: result.series,
    page: result.page,
    totalPages: result.totalPages,
  };
}

async function searchAnimeMedia(
  query: string,
  page: number,
  signal: AbortSignal,
): Promise<MediaSearchResult<Anime>> {
  const result = await searchAnime(query, page, signal);
  return {
    items: result.anime,
    page: result.page,
    totalPages: result.totalPages,
  };
}

type MediaSearchState<T> = MediaSearchSnapshot<T> & { key: string };

function useMediaSearch<T>(
  search: MediaSearchFn<T>,
  query: string,
  page: number,
  enabled: boolean,
  fallbackMessage: string,
): MediaSearchSnapshot<T> {
  const trimmed = query.trim();
  const key = `${trimmed}|${page}|${enabled ? "on" : "off"}`;
  const [state, setState] = useState<MediaSearchState<T>>({
    key: "",
    status: "idle",
    items: [],
    page: 1,
    totalPages: 1,
    error: null,
  });

  // Drop cached result/error while disabled/empty so re-enabling with the
  // same query/page shows loading instead of replaying stale state.
  const [prevKey, setPrevKey] = useState(key);
  if (prevKey !== key) {
    setPrevKey(key);
    if (!enabled || !trimmed) {
      setState({ key: "", status: "idle", items: [], page: 1, totalPages: 1, error: null });
    }
  }

  useEffect(() => {
    if (!trimmed || !enabled) return;
    const controller = new AbortController();

    search(trimmed, page, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setState({
          key,
          status: "ready",
          items: result.items,
          page: result.page,
          totalPages: result.totalPages,
          error: null,
        });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          cause instanceof Error ? cause.message : fallbackMessage;
        setState({
          key,
          status: "error",
          items: [],
          page,
          totalPages: 1,
          error: message,
        });
      });

    return () => controller.abort();
  }, [search, trimmed, page, key, enabled, fallbackMessage]);

  if (state.key === key) return state;
  if (!trimmed || !enabled) {
    return { status: "idle", items: [], page: 1, totalPages: 1, error: null };
  }
  return { status: "loading", items: [], page, totalPages: 1, error: null };
}

export function useFilmSearch(query: string, page: number, enabled = true) {
  const { status, items, page: resultPage, totalPages, error } = useMediaSearch(
    searchFilmMedia,
    query,
    page,
    enabled,
    "Gagal mencari film",
  );
  return { status, films: items, page: resultPage, totalPages, error };
}

export function useSeriesSearch(query: string, page: number, enabled = true) {
  const { status, items, page: resultPage, totalPages, error } = useMediaSearch(
    searchSeriesMedia,
    query,
    page,
    enabled,
    "Gagal mencari series",
  );
  return { status, series: items, page: resultPage, totalPages, error };
}

export function useAnimeSearch(query: string, page: number, enabled = true) {
  const { status, items, page: resultPage, totalPages, error } = useMediaSearch(
    searchAnimeMedia,
    query,
    page,
    enabled,
    "Gagal mencari anime",
  );
  return { status, anime: items, page: resultPage, totalPages, error };
}
