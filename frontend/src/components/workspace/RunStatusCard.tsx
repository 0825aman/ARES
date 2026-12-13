'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Hourglass,
  Loader2,
  Zap,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils/cn';
import { getRun } from '@/lib/api/runs';
import type { ResearchRun } from '@/lib/types/run';

const POLL_INTERVAL = 3000;

const STAGES = [
  'Initializing',
  'Processing documents',
  'Searching the web',
  'Collecting evidence',
  'Synthesizing findings',
  'Generating report',
  'Complete',
];

function stageIndex(stage: string | null): number {
  if (!stage) return 0;
  const idx = STAGES.findIndex((s) => s.toLowerCase() === stage.toLowerCase());
  return idx >= 0 ? idx : 0;
}

function formatElapsed(startedAt: string | null, createdAt?: string | null): string {
  const ref = startedAt || createdAt;
  if (!ref) return '00:00';
  const elapsed = Math.max(0, Math.floor((Date.now() - new Date(ref).getTime()) / 1000));
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

interface RunStatusCardProps {
  projectId: string;
  initialRun: ResearchRun;
  liveRun?: ResearchRun | null;
  sseConnected?: boolean;
  onRunCompleted?: () => void;
}

export function RunStatusCard({
  projectId,
  initialRun,
  liveRun,
  sseConnected = false,
  onRunCompleted,
}: RunStatusCardProps) {
  const router = useRouter();
  const [run, setRun] = useState<ResearchRun>(initialRun);
  const [elapsed, setElapsed] = useState('');
  const onRunCompletedRef = useRef(onRunCompleted);
  useEffect(() => {
    onRunCompletedRef.current = onRunCompleted;
  });

  useEffect(() => {
    setRun(initialRun);
  }, [initialRun]);

  useEffect(() => {
    if (liveRun) {
      setRun(liveRun);
    }
  }, [liveRun]);

  useEffect(() => {
    setElapsed(formatElapsed(run.started_at, run.created_at));
    const ticker = setInterval(() => {
      setElapsed(formatElapsed(run.started_at, run.created_at));
    }, 1000);
    return () => clearInterval(ticker);
  }, [run.started_at, run.created_at]);

  useEffect(() => {
    const isActive =
      run.status === 'pending' ||
      run.status === 'running' ||
      run.status === 'awaiting_approval';
    if (!isActive) return;

    const interval = setInterval(async () => {
      try {
        const updated = await getRun(projectId, run.id);
        setRun(updated);
        if (updated.status === 'completed' || updated.status === 'failed') {
          clearInterval(interval);
          if (onRunCompletedRef.current) {
            onRunCompletedRef.current();
          } else {
            router.refresh();
          }
        }
      } catch {
        // Keep polling
      }
    }, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [run.id, run.status, projectId, router]);

  const prevStatusRef = useRef(run.status);
  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = run.status;
    if (
      (prev === 'running' || prev === 'awaiting_approval' || prev === 'pending') &&
      (run.status === 'completed' || run.status === 'failed')
    ) {
      if (onRunCompletedRef.current) onRunCompletedRef.current();
    }
  }, [run.status]);

  const stageIdx = stageIndex(run.current_stage);
  const isActive =
    run.status === 'pending' ||
    run.status === 'running' ||
    run.status === 'awaiting_approval';
  const isAwaitingApproval = run.status === 'awaiting_approval';
  const isCompleted = run.status === 'completed';
  const isFailed = run.status === 'failed';

  const statusTone = isCompleted
    ? 'status-verified'
    : isFailed
      ? 'status-failed'
      : isAwaitingApproval
        ? 'status-paused'
        : 'status-running';

  const statusLabel = isAwaitingApproval
    ? 'Paused'
    : isCompleted
      ? 'Completed'
      : isFailed
        ? 'Failed'
        : 'Running';

  return (
    <Card>
      <CardHeader className="pb-3 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <CardTitle className="flex items-center gap-2 text-[15px] font-medium">
            {isAwaitingApproval ? (
              <Hourglass className="h-4 w-4 text-status-paused" />
            ) : isActive ? (
              <Loader2 className="h-4 w-4 text-primary animate-spin" />
            ) : isCompleted ? (
              <CheckCircle2 className="h-4 w-4 text-status-verified" />
            ) : (
              <AlertCircle className="h-4 w-4 text-status-failed" />
            )}
            <span>
              {isAwaitingApproval
                ? 'Paused for approval'
                : isActive
                  ? 'Sequential research run in progress'
                  : isCompleted
                    ? 'Sequential research complete'
                    : 'Sequential research failed'}
            </span>
          </CardTitle>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone="neutral" className="capitalize">
              Sequential · {run.verification_depth}
            </Badge>
            <Badge tone={statusTone} dot={isActive && !isAwaitingApproval}>
              {statusLabel}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Current stage</span>
            <span className="font-medium text-foreground">
              {run.current_stage ?? 'Starting…'}
            </span>
          </div>

          <div className="flex gap-1.5">
            {STAGES.map((stageName, i) => (
              <div
                key={stageName}
                title={stageName}
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors duration-200',
                  i > stageIdx
                    ? 'bg-surface-sunken'
                    : isFailed
                      ? 'bg-status-failed'
                      : isAwaitingApproval
                        ? 'bg-status-paused'
                        : 'bg-primary',
                )}
              />
            ))}
          </div>
        </div>

        {isAwaitingApproval && (
          <div className="rounded-lg border border-status-paused/35 bg-status-paused-soft px-3.5 py-2.5 text-xs text-status-paused">
            This run is paused and requires your approval to continue.
          </div>
        )}

        {isFailed && run.error_message && (
          <div className="rounded-lg border border-status-failed/35 bg-status-failed-soft px-3.5 py-2.5 text-xs text-status-failed">
            {run.error_message}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-mono font-medium text-foreground tabular-nums">
              {elapsed || '00:00'}
            </span>
            <span>{sseConnected ? '· Live' : '· Polling'}</span>
          </div>

          {run.total_tokens_used > 0 && (
            <Link
              href="/tokens"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-sunken px-2.5 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:border-border-strong"
            >
              <Zap className="h-3 w-3 text-primary" />
              <span>{run.total_tokens_used.toLocaleString()} tok</span>
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
