import { Skeleton } from "@/components/ui/skeleton";

type SearchResultsSkeletonProps = {
  showHeader?: boolean;
};

function PosterGridSkeleton() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-gutter-lg sm:grid-cols-4 lg:grid-cols-7">
      {Array.from({ length: 14 }).map((_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="aspect-[2/3] w-full rounded-[8px]" />
          <Skeleton className="h-4 w-4/5 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function SearchResultsSkeleton({ showHeader = true }: SearchResultsSkeletonProps) {
  if (!showHeader) {
    return (
      <div aria-busy="true" aria-label="Memuat hasil pencarian">
        <PosterGridSkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-section" aria-busy="true" aria-label="Memuat hasil pencarian">
      <div className="flex flex-col gap-gutter-md">
        <Skeleton className="h-7 w-72 rounded-md" />
        <Skeleton className="h-4 w-64 rounded-md" />
        <Skeleton className="h-12 w-full max-w-[660px] rounded-full" />
      </div>
      <PosterGridSkeleton />
    </div>
  );
}
