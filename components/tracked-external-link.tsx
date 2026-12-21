"use client";

import type { ReactNode } from "react";
import type { Title } from "@/lib/catalog";
import { recordLastWatched } from "@/lib/watch-history";

type TrackedExternalLinkProps = {
  href: string;
  item: Title;
  className?: string;
  children: ReactNode;
};

export function TrackedExternalLink({
  href,
  item,
  className,
  children,
}: TrackedExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => recordLastWatched(item)}
    >
      {children}
    </a>
  );
}
