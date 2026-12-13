import { Skeleton } from '@/components/ui/skeleton';

export function StatCardSkeleton() {
  return (
    <div className="px-5 py-4 space-y-2.5">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-9 w-16" />
    </div>
  );
}

export function StatsRowSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border">
      {[0, 1, 2, 3].map((i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function RecentProjectRowSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-border/80 last:border-b-0">
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-4 w-56 max-w-full" />
        <Skeleton className="h-3 w-28" />
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
    </div>
  );
}
