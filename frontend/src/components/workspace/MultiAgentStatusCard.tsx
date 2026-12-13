'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Hourglass,
  Loader2,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils/cn';
import { getRun, getSources } from '@/lib/api/runs';
import { ResearchPlanView } from './ResearchPlanView';
import { AgentActivityFeed } from './AgentActivityFeed';
import type { AgentEvent, ResearchPlan, ResearchRun, Source } from '@/lib/types/run';

const POLL_INTERVAL = 3000;

interface StageDefinition {
  id: string;
  label: string;
}

const SWARM_STAGES: StageDefinition[] = [
  { id: 'initializing', label: 'Init' },
  { id: 'planning', label: 'Plan' },
  { id: 'researching', label: 'Research' },
  { id: 'finalizing', label: 'Critique' },
  { id: 'complete', label: 'Synthesis' },
];

function stageIndex(stage: string | null): number {
  if (!stage) return 0;
  const s = stage.toLowerCase();
  const idx = SWARM_STAGES.findIndex(
    (st) => st.id === s || st.label.toLowerCase() === s,
  );
  if (idx >= 0) return idx;
  if (s.includes('plan')) return 1;
  if (s.includes('res') || s.includes('gather')) return 2;
  if (s.includes('crit') || s.includes('rev') || s.includes('final')) return 3;
  if (s.includes('comp') || s.includes('done') || s.includes('synth')) return 4;
  return 0;
}

function formatElapsed(startedAt: string | null, createdAt?: string | null): string {
  const ref = startedAt || createdAt;
  if (!ref) return '00:00';
  const elapsed = Math.max(0, Math.floor((Date.now() - new Date(ref).getTime()) / 1000));
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function sourceDomain(source: Source): string {
  if (source.url) {
    try {
      return new URL(source.url).hostname.replace(/^www\./, '');
    } catch {
      // fall through
    }
  }
  if (source.venue) return source.venue;
  return source.title ? source.title.slice(0, 24) : source.source_type;
}

function sourceInitial(source: Source): string {
  const host = sourceDomain(source);
  return host.charAt(0).toUpperCase() || 'S';
}

interface MultiAgentStatusCardProps {
  projectId: string;
  initialRun: ResearchRun;
  liveRun?: ResearchRun | null;
  liveEvents?: AgentEvent[];
  liveSources?: Source[];
  previewPlan?: ResearchPlan | null;
  previewEvents?: AgentEvent[];
  sseConnected?: boolean;
  onRunCompleted?: () => void;
  onViewSources?: () => void;
}

export function MultiAgentStatusCard({
  projectId,
  initialRun,
  liveRun,
  liveEvents,
  liveSources,
  previewPlan,
  previewEvents,
  sseConnected = false,
  onRunCompleted,
  onViewSources,
}: MultiAgentStatusCardProps) {
  const [run, setRun] = useState<ResearchRun>(initialRun);
  const [elapsed, setElapsed] = useState('');
  const [fetchedSources, setFetchedSources] = useState<Source[]>([]);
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
    if (previewPlan !== undefined) return;
    const isActiveStatus =
      run.status === 'pending' ||
      run.status === 'running' ||
      run.status === 'awaiting_approval';
    if (!isActiveStatus) return;

    const interval = setInterval(async () => {
      try {
        const updated = await getRun(projectId, run.id);
        setRun(updated);
        if (updated.status === 'completed' || updated.status === 'failed') {
          clearInterval(interval);
          if (onRunCompletedRef.current) onRunCompletedRef.current();
        }
      } catch {
        // Keep polling
      }
    }, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [run.id, run.status, projectId, previewPlan]);

  // Fetch active run sources for the "Reading N sources" strip
  useEffect(() => {
    if (liveSources && liveSources.length > 0) return;
    let cancelled = false;
    getSources(projectId, run.id)
      .then((res) => {
        if (!cancelled) setFetchedSources(res.items);
      })
      .catch(() => {
        // Ignore when no sources collected yet
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, run.id, liveSources]);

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

  const currentIdx = stageIndex(run.current_stage);
  const isActive =
    run.status === 'pending' ||
    run.status === 'running' ||
    run.status === 'awaiting_approval';
  const isAwaitingApproval = run.status === 'awaiting_approval';
  const isCompleted = run.status === 'completed';
  const isFailed = run.status === 'failed';

  // Merge initial sources with streaming SSE sources
  const readingSources = (() => {
    const map = new Map<string, Source>();
    for (const s of liveSources ?? []) map.set(s.id, s);
    for (const s of fetchedSources) {
      if (!map.has(s.id)) map.set(s.id, s);
    }
    return Array.from(map.values());
  })();

  const statusTone = isCompleted
    ? 'status-verified'
    : isFailed
      ? 'status-failed'
      : isAwaitingApproval
        ? 'status-paused'
        : 'status-running';

  const statusLabel = isAwaitingApproval
    ? 'Awaiting approval'
    : isCompleted
      ? 'Completed'
      : isFailed
        ? 'Failed'
        : 'Running';

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5 space-y-5">
          {/* Header status & metadata */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              {isAwaitingApproval ? (
                <Hourglass className="h-4 w-4 text-status-paused shrink-0" />
              ) : isActive ? (
                <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />
              ) : isCompleted ? (
                <CheckCircle2 className="h-4 w-4 text-status-verified shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-status-failed shrink-0" />
              )}
              <span>
                {isAwaitingApproval
                  ? 'Paused at checkpoint'
                  : isActive
                    ? 'Researching across 4-agent swarm'
                    : isCompleted
                      ? 'Synthesis ready'
                      : 'Run halted'}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="neutral" className="capitalize">
                Multi-agent · {run.verification_depth}
              </Badge>
              <Badge tone={statusTone} dot={isActive && !isAwaitingApproval}>
                {statusLabel}
              </Badge>
            </div>
          </div>

          {/* Slim 5-step horizontal progress line */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-1">
              {SWARM_STAGES.map((st, i) => {
                const isPast = isCompleted || i < currentIdx;
                const isCurrent = !isCompleted && !isFailed && i === currentIdx;
                const isStepFailed = isFailed && i === currentIdx;

                return (
                  <div key={st.id} className="flex flex-1 items-center last:flex-none">
                    <div className="flex flex-col items-center gap-1.5 min-w-0">
                      <div
                        aria-current={isCurrent ? 'step' : undefined}
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full border transition-all duration-200',
                          isPast && 'border-primary bg-primary text-primary-foreground',
                          isCurrent &&
                            !isAwaitingApproval &&
                            'border-primary bg-primary ring-4 ring-primary/20 text-primary-foreground',
                          isCurrent &&
                            isAwaitingApproval &&
                            'border-status-paused bg-status-paused ring-4 ring-status-paused/20 text-primary-foreground',
                          isStepFailed &&
                            'border-status-failed bg-status-failed text-primary-foreground',
                          !isPast &&
                            !isCurrent &&
                            !isStepFailed &&
                            'border-border-strong bg-background',
                        )}
                      >
                        {isPast ? (
                          <Check className="h-3 w-3" />
                        ) : isCurrent ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground animate-pulse" />
                        ) : isStepFailed ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                        ) : null}
                      </div>
                      <span
                        className={cn(
                          'text-[11px] font-medium whitespace-nowrap',
                          isPast || isCurrent
                            ? 'text-foreground'
                            : 'text-subtle-foreground',
                        )}
                      >
                        {st.label}
                      </span>
                    </div>

                    {i < SWARM_STAGES.length - 1 && (
                      <div
                        className={cn(
                          'mx-2 -mt-5 h-px flex-1 transition-colors duration-200',
                          isCompleted || i < currentIdx ? 'bg-primary' : 'bg-border',
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Timing & Token Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5" />
              <span className="font-mono font-medium text-foreground tabular-nums">
                {elapsed || '00:00'}
              </span>
              <span>· {sseConnected ? 'Live stream' : 'Polling'}</span>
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

          {isFailed && run.error_message && (
            <div className="rounded-lg border border-status-failed/35 bg-status-failed-soft px-3.5 py-2.5 text-xs text-status-failed">
              {run.error_message}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Research Plan Checklist */}
      <ResearchPlanView
        projectId={projectId}
        runId={run.id}
        pollingInterval={isActive ? 3000 : 10000}
        initialPlan={previewPlan}
      />

      {/* Reading N Sources Live Pill Strip */}
      {readingSources.length > 0 && (
        <div className="rounded-xl border border-border bg-card px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-foreground">
              Reading {readingSources.length} source{readingSources.length === 1 ? '' : 's'}
            </span>
            {onViewSources && (
              <button
                type="button"
                onClick={onViewSources}
                className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                Inspect all
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {readingSources.slice(0, 12).map((src) => {
              const label = sourceDomain(src);
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={onViewSources}
                  className="inline-flex max-w-[200px] items-center gap-1.5 rounded-full border border-border bg-surface-sunken px-2.5 py-1 text-xs text-foreground transition-colors hover:border-border-strong"
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-border bg-card text-[10px] font-medium text-muted-foreground">
                    {sourceInitial(src)}
                  </span>
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Collapsed-by-default Activity Stream */}
      <AgentActivityFeed
        projectId={projectId}
        runId={run.id}
        liveEvents={liveEvents}
        initialEvents={previewEvents}
        sseConnected={sseConnected}
        runCompleted={!isActive}
      />
    </div>
  );
}
