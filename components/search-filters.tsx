"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  categoryFilters,
  searchUrl,
  type CategoryFilter,
} from "@/lib/search";
import { CloseIcon, SearchIcon } from "@/components/icons";

type SearchFiltersProps = {
  initialQuery: string;
  initialCategory: CategoryFilter;
};

export function SearchFilters({ initialQuery, initialCategory }: SearchFiltersProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const inputRef = useRef<HTMLInputElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/") return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      event.preventDefault();
      inputRef.current?.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const handle = window.setTimeout(() => {
      router.replace(searchUrl(query, category), { scroll: false });
    }, 300);
    return () => window.clearTimeout(handle);
  }, [query, category, router]);

  return (
    <div className="flex flex-col gap-gutter-md">
      <form
        role="search"
        method="get"
        action="/search"
        onSubmit={(event) => event.preventDefault()}
        className="flex h-12 w-full max-w-[660px] items-center rounded-full border border-border-subtle bg-surface-elevated px-gutter-lg transition-colors duration-150 focus-within:border-border-strong"
      >
        <SearchIcon className="mr-gutter-sm h-5 w-5 shrink-0 text-on-surface-muted" />
        <input
          ref={inputRef}
          type="search"
          name="q"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Cari film, series, anime"
          placeholder='Cari film, series, anime (mis. "Frieren")...'
          className="w-full min-w-0 border-0 bg-transparent p-0 text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:ring-0"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Hapus pencarian"
            className="ml-gutter-sm shrink-0 rounded-sm p-0.5 text-on-surface-muted transition-colors duration-150 hover:text-on-surface"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        ) : (
          <kbd className="ml-gutter-sm hidden shrink-0 rounded-sm border border-border-strong bg-surface-pill px-1.5 py-0.5 font-mono text-mono-badge text-on-surface-muted sm:inline-block">
            /
          </kbd>
        )}
      </form>

      <div
        className="flex flex-wrap items-center gap-gutter-sm"
        role="group"
        aria-label="Filter kategori"
      >
        {categoryFilters.map((filter) => {
          const active = category === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(filter.value)}
              className={`rounded-full px-3 py-1 font-label text-label-md transition-colors duration-150 ${
                active
                  ? "bg-primary text-on-primary"
                  : "border border-border-subtle bg-surface-elevated text-on-surface-muted hover:text-on-surface"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
