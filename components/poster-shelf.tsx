import type { Category, Title } from "@/lib/catalog";
import { CategoryLink } from "@/components/category-link";
import { HorizontalScroller } from "@/components/horizontal-scroller";
import { PosterCard } from "@/components/poster-card";

type PosterShelfProps = {
  id: string;
  heading: string;
  category?: Category;
  layout?: "grid" | "slider";
  items: Title[];
};

export function PosterShelf({
  id,
  heading,
  category,
  layout = "grid",
  items,
}: PosterShelfProps) {
  const slider = layout === "slider";
  return (
    <section id={id} aria-labelledby={`${id}-heading`}>
      <div className="mb-gutter-lg flex items-center justify-between">
        <h2 id={`${id}-heading`} className="font-headline text-headline-lg text-on-surface">
          {heading}
        </h2>
        {category ? (
          <CategoryLink
            category={category}
            className="font-label text-label-md text-on-surface-muted transition-colors duration-150 hover:text-on-surface"
          >
            Lihat Semua →
          </CategoryLink>
        ) : null}
      </div>
      {slider ? (
        <HorizontalScroller>
          {items.map((item) => (
            <div
              key={`${item.category}-${item.slug}`}
              className="w-[calc((100%-16px)/2)] shrink-0 snap-start sm:w-[calc((100%-48px)/4)] lg:w-[calc((100%-96px)/7)]"
            >
              <PosterCard item={item} />
            </div>
          ))}
        </HorizontalScroller>
      ) : (
        <div className="grid grid-cols-2 items-stretch gap-gutter-lg sm:grid-cols-4 lg:grid-cols-7">
          {items.map((item) => (
            <PosterCard key={`${item.category}-${item.slug}`} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}
