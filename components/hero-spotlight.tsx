"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { HeroSlide } from "@/lib/catalog";
import { PlayIcon } from "@/components/icons";

type HeroSpotlightProps = {
  slides: HeroSlide[];
};

export function HeroSpotlight({ slides }: HeroSpotlightProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const slide = slides[activeIndex];

  return (
    <section aria-label="Sorotan Utama" className="relative h-[520px] w-full overflow-hidden border-b border-border-subtle bg-surface">
      <Image
        key={slide.slug}
        src={slide.image}
        alt={slide.title}
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-linear-to-r from-surface via-surface/85 to-transparent" />
      <div className="absolute inset-0 bg-linear-to-t from-surface via-surface/35 to-transparent" />

      <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-gutter-lg pb-10 lg:px-page-margin">
        <div className="flex max-w-xl flex-col items-start gap-gutter-lg">
          <span className="inline-flex items-center rounded-full border border-border-subtle bg-surface-elevated/90 px-3 py-1 font-label text-label-sm tracking-wider text-on-surface backdrop-blur-sm">
            {slide.badge}
          </span>

          <h1 className="text-balance font-display text-display-hero-mobile text-on-surface lg:text-display-hero">
            {slide.title}
          </h1>

          <p className="line-clamp-2 max-w-lg text-pretty font-body text-body-md text-on-surface-muted">
            {slide.synopsis}
          </p>

          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
            <Link
              href={`/title/${slide.slug}`}
              className="inline-flex items-center justify-center gap-gutter-sm rounded-[8px] bg-primary px-5 py-2.5 font-label text-label-lg text-on-primary transition-transform duration-150 ease-out hover:opacity-90 active:scale-95"
            >
              <PlayIcon className="h-4 w-4" />
              Tonton Sekarang
            </Link>
            <Link
              href={`/title/${slide.slug}`}
              className="inline-flex items-center justify-center gap-gutter-sm rounded-[8px] border border-border-subtle bg-surface-elevated/90 px-5 py-2.5 font-label text-label-lg text-on-surface backdrop-blur-sm transition-colors duration-150 ease-out hover:border-border-strong hover:bg-surface-hover"
            >
              Detail Tayangan
            </Link>
          </div>

          <div className="flex items-center gap-gutter-sm pt-gutter-md" role="group" aria-label="Pilih sorotan">
            {slides.map((item, index) => {
              const active = index === activeIndex;
              return (
                <button
                  key={item.slug}
                  type="button"
                  aria-pressed={active}
                  aria-label={`Sorotan ${index + 1}`}
                  onClick={() => setActiveIndex(index)}
                  className={
                    active
                      ? "h-1.5 w-6 rounded-full bg-primary transition-all duration-150"
                      : "h-1.5 w-1.5 rounded-full bg-on-surface-subtle transition-all duration-150 hover:bg-on-surface-muted"
                  }
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
