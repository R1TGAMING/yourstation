import { Skeleton } from "@/components/ui/skeleton";

export function FilmStreamSkeleton() {
  return (
    <main aria-label="Memuat halaman tonton film" aria-busy="true" className="flex-1">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-gutter-xl px-gutter-lg py-gutter-xl lg:px-page-margin">
        <Skeleton className="h-8 w-48 rounded-full" />

        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-4 w-14 rounded-md" />
            <Skeleton className="h-4 w-20 rounded-md" />
          </div>
          <Skeleton className="h-10 w-3/4 rounded-md lg:h-12" />
        </div>

        <Skeleton className="aspect-video w-full rounded-lg" />

        <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
          <Skeleton className="h-[70px] w-full rounded" />
          <Skeleton className="h-[70px] w-full rounded" />
        </div>

        <section className="flex flex-col gap-gutter-md">
          <Skeleton className="h-6 w-32 rounded-md" />
          <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded" />
            ))}
          </div>
        </section>

        <div className="flex max-w-prose flex-col gap-gutter-sm">
          <Skeleton className="h-6 w-28 rounded-md" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-full rounded-md" />
            <Skeleton className="h-4 w-full rounded-md" />
            <Skeleton className="h-4 w-2/3 rounded-md" />
          </div>
        </div>

        <section className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between">
            <Skeleton className="h-7 w-48 rounded-md" />
            <Skeleton className="h-4 w-20 rounded-full" />
          </div>
          <div className="grid grid-cols-2 items-stretch gap-gutter-lg sm:grid-cols-4 lg:grid-cols-7">
            {Array.from({ length: 7 }).map((_, index) => (
              <div key={index} className="flex flex-col gap-2">
                <Skeleton className="aspect-[2/3] w-full rounded-[8px]" />
                <Skeleton className="h-4 w-4/5 rounded-md" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
