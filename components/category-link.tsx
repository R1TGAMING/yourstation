import Link from "next/link";
import type { ReactNode } from "react";
import type { Category } from "@/lib/catalog";

type CategoryLinkProps = {
  category: Category;
  className?: string;
  children: ReactNode;
};

export function CategoryLink({ category, className, children }: CategoryLinkProps) {
  return (
    <Link href={`/search?kategori=${category}`} className={className}>
      {children}
    </Link>
  );
}
