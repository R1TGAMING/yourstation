import type { ComponentProps } from "react";

export function Skeleton({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-surface-hover ${className}`}
      {...props}
    />
  );
}
