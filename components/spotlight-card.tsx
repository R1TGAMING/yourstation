import Image from "next/image";
import Link from "next/link";
import type { Title } from "@/lib/catalog";
import { categoryBadgeClass, platformLabel } from "@/lib/ui";

type SpotlightCardProps = {
  item: Title;
};

export function SpotlightCard({ item }: SpotlightCardProps) {
  const body = (
    <article className="group">
      <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border-subtle bg-surface-elevated transition-colors duration-200 group-hover:border-border-strong">
        <Image
          src={item.poster}
          alt={item.title}
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover object-top transition-transform duration-200 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-linear-to-t from-surface via-surface/35 to-transparent" />
        <span
          className={`absolute left-3 top-3 rounded-full border border-border-subtle bg-surface/85 px-2 py-0.5 font-label text-label-sm uppercase tracking-wider backdrop-blur-sm ${categoryBadgeClass(item.category)}`}
        >
          {item.category}
        </span>
        <div className="absolute inset-x-0 bottom-0 p-gutter-lg">
          <h3 className="truncate font-headline text-headline-md text-on-surface">{item.title}</h3>
          <p className="mt-0.5 truncate font-body text-body-sm text-on-surface-muted">
            Tersedia di {platformLabel(item)}
          </p>
        </div>
      </div>
    </article>
  );

  return item.category === "ANIME" ? (
    body
  ) : (
    <Link href={`/title/${item.slug}`} className="block focus-visible:outline-none">
      {body}
    </Link>
  );
}
