import { Skeleton } from "@/components/ui/skeleton";

export function FilmDetailSkeleton() {
  return (
    <main aria-label="Memuat detail tayangan" aria-busy="true" className="flex-1">
      <div className="relative h-[360px] w-full overflow-hidden bg-surface">
        <Skeleton className="absolute inset-0 rounded-none bg-surface-elevated/70" />
        <div className="absolute inset-x-0 top-0 z-10 mx-auto max-w-[1200px] px-gutter-lg pt-gutter-xl lg:px-page-margin">
          <Skeleton className="h-8 w-44 rounded-full" />
        </div>
      </div>

      <section className="relative z-10 mx-auto -mt-48 max-w-[1200px] px-gutter-lg pb-section lg:px-page-margin">
        <div className="flex flex-col items-start gap-gutter-xl md:flex-row lg:gap-section">
          <div className="w-56 shrink-0 md:w-[280px]">
            <Skeleton className="aspect-[2/3] w-full rounded-lg" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-gutter-xl">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-4 w-12 rounded-md" />
              <Skeleton className="h-4 w-20 rounded-md" />
              <Skeleton className="h-4 w-14 rounded-md" />
              <Skeleton className="h-4 w-12 rounded-md" />
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <Skeleton className="h-10 w-3/4 rounded-md lg:h-12" />
              <Skeleton className="h-5 w-48 rounded-md" />
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <Skeleton className="h-7 w-20 rounded-full" />
              <Skeleton className="h-7 w-24 rounded-full" />
              <Skeleton className="h-7 w-16 rounded-full" />
            </div>

            <div className="flex max-w-prose flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">Sinopsis</h2>
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-11/12 rounded-md" />
                <Skeleton className="h-4 w-2/3 rounded-md" />
              </div>
            </div>

            <div className="grid max-w-prose grid-cols-1 gap-gutter-md sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex flex-col gap-1.5">
                  <Skeleton className="h-3 w-16 rounded-md" />
                  <Skeleton className="h-4 w-32 rounded-md" />
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-gutter-md">
              <Skeleton className="h-6 w-24 rounded-md" />
              <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-3 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <Skeleton key={index} className="h-11 w-full rounded" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
