'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { TopRunToken } from '@/lib/types/token';

interface MissionTokenLeaderboardProps {
  runs: TopRunToken[];
  totalTokens: number;
}

function getRunStatusChip(status: string): {
  label: string;
  tone:
    | 'status-verified'
    | 'status-running'
    | 'status-paused'
    | 'status-failed'
    | 'status-neutral';
  icon: React.ComponentType<{ className?: string }>;
} {
  const s = status.toLowerCase();
  if (s === 'completed') {
    return { label: 'Completed', tone: 'status-verified', icon: CheckCircle2 };
  }
  if (s === 'running' || s === 'in_progress') {
    return { label: 'Running', tone: 'status-running', icon: Clock };
  }
  if (s === 'awaiting_approval' || s === 'paused') {
    return { label: 'Awaiting approval', tone: 'status-paused', icon: AlertCircle };
  }
  if (s === 'failed') {
    return { label: 'Failed', tone: 'status-failed', icon: XCircle };
  }
  return { label: status, tone: 'status-neutral', icon: Clock };
}

export function MissionTokenLeaderboard({
  runs,
  totalTokens,
}: MissionTokenLeaderboardProps) {
  if (!runs || runs.length === 0) {
    return null;
  }

  const maxRunTokens = Math.max(...runs.map((r) => r.tokens), 1);

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-col gap-1 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-[15px] font-medium text-foreground">
            Run consumption leaderboard
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Highest token-consuming research runs across {totalTokens.toLocaleString()} total tokens.
          </p>
        </div>
        <span className="text-xs text-subtle-foreground font-mono tabular-nums">
          Top {runs.length} runs
        </span>
      </div>

      <div className="space-y-2.5">
        {runs.map((run, idx) => {
          const barWidth = Math.max((run.tokens / maxRunTokens) * 100, 3);
          const chip = getRunStatusChip(run.status);
          const StatusIcon = chip.icon;

          return (
            <Link
              key={run.run_id}
              href={`/projects/${run.project_id}/runs/${run.run_id}`}
              className="group block rounded-lg border border-border bg-surface-sunken p-3.5 transition-colors duration-150 hover:border-border-strong hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-border bg-card font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="truncate text-[14px] font-medium text-foreground transition-colors group-hover:text-primary">
                    {run.project_title}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-subtle-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-foreground" />
                  {run.project_category && (
                    <Badge tone="neutral" className="hidden md:inline-flex shrink-0">
                      {run.project_category}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0 text-xs">
                  <Badge tone={chip.tone}>
                    <StatusIcon className="h-3 w-3 shrink-0" />
                    <span>{chip.label}</span>
                  </Badge>
                  <span className="font-mono text-muted-foreground tabular-nums">
                    {run.calls} calls
                  </span>
                  <span className="font-mono font-medium text-foreground tabular-nums">
                    {run.tokens.toLocaleString()} tok
                  </span>
                  <span className="font-mono text-subtle-foreground tabular-nums">
                    ({run.percentage}%)
                  </span>
                </div>
              </div>

              {run.research_question && (
                <p className="mt-1.5 text-xs text-muted-foreground line-clamp-1">
                  {run.research_question}
                </p>
              )}

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-card border border-border/60">
                <div
                  style={{ width: `${barWidth}%` }}
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                />
              </div>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
