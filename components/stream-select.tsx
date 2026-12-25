"use client";

import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";

type StreamSelectOption = {
  value: string;
  label: string;
};

type StreamSelectProps = {
  name: string;
  label: string;
  value: string;
  options: StreamSelectOption[];
  /** Base path (e.g. /series/tv-63174/stream) for the query URL. */
  path: string;
  /** Current query params to start from; the chosen value overrides `name`. */
  params: Record<string, string>;
  /** Params to drop when this select changes (e.g. reset episode on season). */
  clearOnChange?: string[];
};

/**
 * A dropdown that navigates to a new URL on change, so episode/server/season
 * choices are shareable links rather than a grid of buttons. All props are
 * plain data so it can be rendered from a Server Component.
 */
export function StreamSelect({
  name,
  label,
  value,
  options,
  path,
  params,
  clearOnChange = [],
}: StreamSelectProps) {
  const router = useRouter();

  const onChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = new URLSearchParams(params);
    for (const key of clearOnChange) next.delete(key);
    next.set(name, event.currentTarget.value);
    router.push(`${path}?${next.toString()}`);
  };

  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-subtle">
        {label}
      </span>
      <select
        name={name}
        value={value}
        onChange={onChange}
        className="h-10 w-full truncate rounded border border-border-subtle bg-surface-elevated px-3 font-label text-label-md text-on-surface transition-colors duration-150 hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
