"use client";

import { PosterShelf } from "@/components/poster-shelf";
import { useLastWatched } from "@/lib/watch-history";

export function LastWatchedShelf() {
  const items = useLastWatched();
  if (items.length === 0) return null;

  return (
    <PosterShelf
      id="tontonan-terakhir"
      heading="Tontonan Terakhir"
      layout="slider"
      items={items}
    />
  );
}
