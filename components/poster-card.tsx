import Image from "next/image";
import Link from "next/link";
import type { Title } from "@/lib/catalog";
import { animeDetailPath } from "@/lib/anime";
import { categoryBadgeClass, platformLabel, platformLabelClass } from "@/lib/ui";

type PosterCardProps = {
  item: Title;
};

export function PosterCard({ item }: PosterCardProps) {
  const body = (
    <>
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[8px] border border-border-subtle bg-surface-elevated transition-colors duration-200 group-hover:border-border-strong">
        <Image
          src={item.poster}
          alt={item.title}
          fill
          unoptimized
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 13vw"
          className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
        <span
          className={`absolute left-2 top-2 rounded-full border border-border-subtle bg-surface/85 px-2 py-0.5 font-label text-label-sm uppercase tracking-wider backdrop-blur-sm ${categoryBadgeClass(item.category)}`}
        >
          {item.category}
        </span>
        <div className="absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-surface via-surface/80 to-transparent px-2 pb-2 pt-6">
          <span
            className={`whitespace-nowrap rounded border border-border-subtle bg-surface-elevated/90 px-2 py-0.5 font-label text-label-sm ${platformLabelClass(item)}`}
          >
            {platformLabel(item)}
          </span>
        </div>
      </div>
      <h3 className="mt-2 truncate font-title text-title-md text-on-surface">{item.title}</h3>
    </>
  );

  const href =
    item.category === "ANIME" ? animeDetailPath(item.slug) : `/title/${item.slug}`;

  return (
    <article className="group">
      <Link href={href} className="block focus-visible:outline-none">
        {body}
      </Link>
    </article>
  );
}
