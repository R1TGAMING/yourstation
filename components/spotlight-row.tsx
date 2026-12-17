import type { Title } from "@/lib/catalog";
import { SpotlightCard } from "@/components/spotlight-card";

type SpotlightRowProps = {
  items: Title[];
};

export function SpotlightRow({ items }: SpotlightRowProps) {
  return (
    <section id="rilis-terbaru" aria-labelledby="rilis-heading">
      <div className="mb-gutter-lg flex items-center justify-between">
        <h2 id="rilis-heading" className="font-headline text-headline-lg text-on-surface">
          Sorotan &amp; Rilis Terbaru
        </h2>
        <span className="font-label text-label-md text-on-surface-muted">Pilihan Editor</span>
      </div>
      <div className="grid grid-cols-1 items-stretch gap-gutter-xl md:grid-cols-3">
        {items.map((item) => (
          <SpotlightCard key={item.slug} item={item} />
        ))}
      </div>
    </section>
  );
}
