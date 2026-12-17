"use client";

import { useEffect, useState } from "react";
import { fetchFilms, searchFilms, type Film } from "@/lib/film";

type FilmsState =
  | { status: "loading"; films: Film[]; error: null }
  | { status: "ready"; films: Film[]; error: null }
  | { status: "error"; films: Film[]; error: string };

export function useFilms(enabled = true) {
  const [state, setState] = useState<FilmsState>({
    status: "loading",
    films: [],
    error: null,
  });

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    fetchFilms()
      .then((films) => {
        if (active) setState({ status: "ready", films, error: null });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const message =
          cause instanceof Error ? cause.message : "Gagal mengambil daftar film";
        setState({ status: "error", films: [], error: message });
      });

    return () => {
      active = false;
    };
  }, [enabled]);

  return state;
}

type FilmSearchSnapshot =
  | { status: "idle"; films: Film[]; page: number; totalPages: number; error: null }
  | { status: "loading"; films: Film[]; page: number; totalPages: number; error: null }
  | { status: "ready"; films: Film[]; page: number; totalPages: number; error: null }
  | { status: "error"; films: Film[]; page: number; totalPages: number; error: string };

type FilmSearchState = FilmSearchSnapshot & { key: string };

export function useFilmSearch(query: string, page: number): FilmSearchSnapshot {
  const trimmed = query.trim();
  const key = `${trimmed}|${page}`;
  const [state, setState] = useState<FilmSearchState>({
    key: "",
    status: "idle",
    films: [],
    page: 1,
    totalPages: 1,
    error: null,
  });

  useEffect(() => {
    if (!trimmed) return;
    const controller = new AbortController();

    searchFilms(trimmed, page, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setState({
          key,
          status: "ready",
          films: result.films,
          page: result.page,
          totalPages: result.totalPages,
          error: null,
        });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        const message = cause instanceof Error ? cause.message : "Gagal mencari film";
        setState({
          key,
          status: "error",
          films: [],
          page,
          totalPages: 1,
          error: message,
        });
      });

    return () => controller.abort();
  }, [trimmed, page, key]);

  if (state.key === key) return state;
  if (!trimmed) {
    return { status: "idle", films: [], page: 1, totalPages: 1, error: null };
  }
  return { status: "loading", films: [], page, totalPages: 1, error: null };
}
