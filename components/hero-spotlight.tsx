"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import type { HeroSlide } from "@/lib/catalog";
import { PlayIcon } from "@/components/icons";

type HeroSpotlightProps = {
  slides: HeroSlide[];
};

export function HeroSpotlight({ slides }: HeroSpotlightProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPointerDown, setIsPointerDown] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [slideDirection, setSlideDirection] = useState<"left" | "right">("left");
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const slide = slides[activeIndex];

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (slides.length < 2 || isPointerDown) return;
    const timer = window.setInterval(() => {
      setSlideDirection("left");
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [slides.length, isPointerDown]);

  if (!slide) return null;

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button, a")) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
    setIsPointerDown(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    setIsPointerDown(false);
    if (!start || slides.length < 2) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 50 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    setSlideDirection(deltaX < 0 ? "left" : "right");
    setActiveIndex((index) => (index + (deltaX < 0 ? 1 : -1) + slides.length) % slides.length);
  };

  const handlePointerCancel = () => {
    pointerStart.current = null;
    setIsPointerDown(false);
  };

  return (
    <section
      aria-label="Sorotan Utama"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      className="relative h-[520px] w-full touch-pan-y overflow-hidden border-b border-border-subtle bg-surface"
    >
      <Image
        key={slide.slug}
        src={slide.image}
        alt={slide.title}
        fill
        priority
        unoptimized
        sizes="100vw"
        className={`object-cover object-center ${reducedMotion ? "" : `hero-slide-enter-${slideDirection}`}`}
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
