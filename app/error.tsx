"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center px-gutter-lg py-gutter-xl">
      <div className="flex max-w-md flex-col items-center gap-gutter-md text-center">
        <h1 className="font-display text-display-hero-mobile text-on-surface">
          Gagal memuat halaman
        </h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Terjadi kesalahan saat mengambil data. Silakan coba lagi beberapa saat.
        </p>
        <div className="flex flex-wrap justify-center gap-gutter-sm">
          <button
            type="button"
            onClick={reset}
            className="rounded-full border border-primary bg-primary px-4 py-2 font-label text-label-md text-on-primary transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Coba lagi
          </button>
          <Link
            href="/"
            className="rounded-full border border-border-subtle bg-surface-elevated px-4 py-2 font-label text-label-md text-on-surface transition-colors duration-150 hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Kembali ke beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
