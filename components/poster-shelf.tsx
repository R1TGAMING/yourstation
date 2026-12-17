import type { Category, Title } from "@/lib/catalog";
import { CategoryLink } from "@/components/category-link";
import { PosterCard } from "@/components/poster-card";

type PosterShelfProps = {
  id: string;
  heading: string;
  category: Category;
  items: Title[];
};

export function PosterShelf({ id, heading, category, items }: PosterShelfProps) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`}>
      <div className="mb-gutter-lg flex items-center justify-between">
        <h2 id={`${id}-heading`} className="font-headline text-headline-lg text-on-surface">
          {heading}
        </h2>
        <CategoryLink
          category={category}
          className="font-label text-label-md text-on-surface-muted transition-colors duration-150 hover:text-on-surface"
        >
          Lihat Semua →
        </CategoryLink>
      </div>
      <div className="grid grid-cols-2 items-stretch gap-gutter-lg sm:grid-cols-4 lg:grid-cols-7">
        {items.map((item) => (
          <PosterCard key={item.slug} item={item} />
        ))}
      </div>
    </section>
  );
}
