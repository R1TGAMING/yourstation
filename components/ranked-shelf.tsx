import type { Title } from "@/lib/catalog";
import { RankedCard } from "@/components/ranked-card";

type RankedShelfProps = {
  items: Title[];
};

export function RankedShelf({ items }: RankedShelfProps) {
  return (
    <section aria-labelledby="populer-heading">
      <div className="mb-gutter-xl flex items-center justify-between">
        <h2 id="populer-heading" className="font-headline text-headline-lg text-on-surface">
          Populer Minggu Ini
        </h2>
        <span className="font-label text-label-md text-on-surface-muted">
          {items.length} Tayangan Teratas
        </span>
      </div>
      <div className="grid grid-cols-2 items-stretch gap-gutter-xl sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item, index) => (
          <RankedCard key={item.slug} item={item} rank={index + 1} />
        ))}
      </div>
    </section>
  );
}
