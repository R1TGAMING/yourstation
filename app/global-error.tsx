"use client";

import { useEffect } from "react";

export default function GlobalError({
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
    <html lang="id">
      <body>
        <main className="flex min-h-screen items-center justify-center bg-surface px-6 py-16 text-on-surface">
          <div className="flex max-w-md flex-col items-center gap-4 text-center">
            <h1 className="text-2xl font-bold">Gagal memuat halaman</h1>
            <p className="text-sm text-on-surface-muted">
              Terjadi kesalahan saat mengambil data. Silakan coba lagi beberapa saat.
            </p>
            <button
              type="button"
              onClick={reset}
              className="rounded-full border border-primary bg-primary px-4 py-2 text-sm font-medium text-on-primary"
            >
              Coba lagi
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
