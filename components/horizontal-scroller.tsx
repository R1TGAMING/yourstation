"use client";

import { useRef, type ReactNode } from "react";

type HorizontalScrollerProps = {
  children: ReactNode;
};

export function HorizontalScroller({ children }: HorizontalScrollerProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByPage = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: direction * track.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-gutter-lg overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <button
        type="button"
        aria-label="Geser ke kiri"
        onClick={() => scrollByPage(-1)}
        className="absolute left-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated/90 font-label text-label-lg text-on-surface backdrop-blur-sm transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex"
      >
        ←
      </button>
      <button
        type="button"
        aria-label="Geser ke kanan"
        onClick={() => scrollByPage(1)}
        className="absolute right-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated/90 font-label text-label-lg text-on-surface backdrop-blur-sm transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex"
      >
        →
      </button>
    </div>
  );
}
