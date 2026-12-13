'use client';

import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Hourglass,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { formatRelativeDate } from '@/lib/utils/format';
import type { ResearchRun, RunStatus } from '@/lib/types/run';

interface RunHistoryProps {
  projectId: string;
  runs: ResearchRun[];
  activeRunId?: string | null;
  onSelectRun?: (run: ResearchRun) => void;
}

function runStatusBadgeMeta(status: RunStatus): {
  label: string;
  tone:
    | 'status-verified'
    | 'status-running'
    | 'status-paused'
    | 'status-failed'
    | 'status-neutral';
  dot?: boolean;
  icon?: React.ReactNode;
} {
  switch (status) {
    case 'completed':
      return {
        label: 'Completed',
        tone: 'status-verified',
        icon: <CheckCircle2 className="h-3 w-3" />,
      };
    case 'running':
      return {
        label: 'Running',
        tone: 'status-running',
        dot: true,
      };
    case 'awaiting_approval':
      return {
        label: 'Awaiting approval',
        tone: 'status-paused',
        icon: <Hourglass className="h-3 w-3" />,
      };
    case 'failed':
      return {
        label: 'Failed',
        tone: 'status-failed',
        icon: <XCircle className="h-3 w-3" />,
      };
    default:
      return {
        label: 'Queued',
        tone: 'status-neutral',
        dot: true,
      };
  }
}

export function RunHistory({
  projectId,
  runs,
  activeRunId,
  onSelectRun,
}: RunHistoryProps) {
  if (runs.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface-sunken px-4 py-8 text-center text-sm text-muted-foreground">
        No research runs recorded yet.
      </div>
    );
  }

  return (
    <div className="divide-y divide-border rounded-xl border border-border bg-card">
      {runs.map((run, idx) => {
        const runNumber = runs.length - idx;
        const statusMeta = runStatusBadgeMeta(run.status);
        const isSelected = activeRunId === run.id;

        return (
          <div
            key={run.id}
            className={cn(
              'flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 transition-colors',
              isSelected && 'bg-primary-soft/50',
            )}
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-medium text-foreground">
                  Run {runNumber}
                </span>
                <Badge
                  tone={statusMeta.tone}
                  dot={statusMeta.dot}
                  className="gap-1"
                >
                  {statusMeta.icon}
                  <span>{statusMeta.label}</span>
                </Badge>
                <Badge tone="neutral" className="capitalize">
                  {run.workflow_mode === 'multi_agent'
                    ? 'Multi-agent'
                    : 'Sequential'}
                </Badge>
                {isSelected && <Badge tone="primary">Selected</Badge>}
              </div>

              <p
                dir="auto"
                className="text-[13px] text-foreground truncate"
              >
                {run.research_question}
              </p>

              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="font-mono text-[11px]">
                  {formatRelativeDate(run.created_at)}
                </span>
                {run.total_tokens_used > 0 && (
                  <span className="font-mono text-[11px]">
                    {run.total_tokens_used.toLocaleString()} tok
                  </span>
                )}
                {run.use_web && (
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    <Globe className="h-3 w-3" />
                    Web
                  </span>
                )}
                {run.use_documents && (
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    <FileText className="h-3 w-3" />
                    Docs
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onSelectRun && (
                <Button
                  type="button"
                  variant={isSelected ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={() => onSelectRun(run)}
                  disabled={isSelected}
                >
                  {isSelected ? 'Viewing' : 'View'}
                </Button>
              )}

              {run.status === 'completed' && (
                <Button variant="secondary" size="sm" asChild>
                  <Link
                    href={`/projects/${projectId}/runs/${run.id}`}
                    title="Open standalone report page"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only">Report link</span>
                  </Link>
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
