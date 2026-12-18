"use client";

import { useState } from "react";
import { categoryFilters, filterTitles, type CategoryFilter } from "@/lib/search";
import { PosterCard } from "@/components/poster-card";
import type { Title } from "@/lib/catalog";

type CatalogSectionProps = {
  items: Title[];
};

export function CatalogSection({ items }: CatalogSectionProps) {
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const filtered = filterTitles(items, "", category);

  return (
    <section id="katalog-lengkap" aria-labelledby="katalog-heading" className="scroll-mt-20">
      <div className="mb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <h2 id="katalog-heading" className="font-headline text-headline-lg text-on-surface">
            Jelajahi Semua Koleksi
          </h2>
          <span className="font-label text-label-md text-on-surface-muted">
            {filtered.length} tayangan
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter kategori koleksi">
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

      <div className="grid grid-cols-2 items-stretch gap-gutter-lg sm:grid-cols-4 lg:grid-cols-7">
        {filtered.map((item) => (
          <PosterCard key={`${item.category}-${item.slug}`} item={item} />
        ))}
      </div>
    </section>
  );
}
