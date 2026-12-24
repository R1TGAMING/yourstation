import Image from "next/image";
import Link from "next/link";
import type { Title } from "@/lib/catalog";
import { platformLabel } from "@/lib/ui";

type RankedCardProps = {
  item: Title;
  rank: number;
};

export function RankedCard({ item, rank }: RankedCardProps) {
  const body = (
    <article className="group relative block pl-5">
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[8px] border border-border-subtle bg-surface-elevated transition-colors duration-200 group-hover:border-border-strong">
        <Image
          src={item.poster}
          alt={item.title}
          fill
          unoptimized
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 18vw"
          className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 flex justify-end bg-linear-to-t from-surface via-surface/80 to-transparent px-2.5 pb-2.5 pt-8">
          <span className="rounded border border-border-subtle bg-surface-elevated/95 px-2 py-0.5 font-label text-label-sm text-on-surface">
            {platformLabel(item)}
          </span>
        </div>
      </div>
      <span className="rank-number pointer-events-none absolute -bottom-2 left-0 z-10" aria-hidden="true">
        {rank}
      </span>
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
