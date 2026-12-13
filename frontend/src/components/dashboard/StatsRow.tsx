import { StatCard } from './StatCard';
import type { ProjectSummaryResponse } from '@/lib/types/project';

interface StatsRowProps {
  summary: ProjectSummaryResponse;
}

export function StatsRow({ summary }: StatsRowProps) {
  const inProgressCount = summary.by_status.in_progress ?? 0;
  const completedCount = summary.by_status.completed ?? 0;
  const queuedCount = summary.by_status.not_started ?? 0;

  return (
    <div className="rounded-xl border border-border bg-card grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
      <StatCard
        label="Total missions"
        value={summary.total}
        subtext="All workspace records"
        className="border-b border-r border-border lg:border-b-0"
      />
      <StatCard
        label="Active runs"
        value={inProgressCount}
        liveDot={inProgressCount > 0}
        subtext="Currently executing"
        className="border-b border-border lg:border-b-0 lg:border-r"
      />
      <StatCard
        label="Completed reports"
        value={completedCount}
        subtext="Verified synthesis"
        className="border-r border-border"
      />
      <StatCard
        label="Queued missions"
        value={queuedCount}
        subtext="Awaiting dispatch"
      />
    </div>
  );
}
