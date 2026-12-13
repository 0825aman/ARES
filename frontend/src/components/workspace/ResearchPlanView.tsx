'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Loader2,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils/cn';
import { getPlan } from '@/lib/api/runs';
import type { ResearchPlan, ResearchTask } from '@/lib/types/run';

interface ResearchPlanViewProps {
  projectId: string;
  runId: string;
  pollingInterval?: number;
  initialPlan?: ResearchPlan | null;
}

function TaskStatusIcon({ status }: { status: ResearchTask['status'] }) {
  switch (status) {
    case 'completed':
      return <CheckCircle2 className="h-4 w-4 text-status-verified shrink-0" />;
    case 'partial':
      return <AlertCircle className="h-4 w-4 text-status-paused shrink-0" />;
    case 'failed':
    case 'fatal_error':
      return <XCircle className="h-4 w-4 text-status-failed shrink-0" />;
    case 'running':
      return <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />;
    default:
      return <Circle className="h-4 w-4 text-subtle-foreground shrink-0" />;
  }
}

function taskStatusMeta(status: ResearchTask['status']): {
  label: string;
  tone: 'status-neutral' | 'status-running' | 'status-verified' | 'status-paused' | 'status-failed';
} {
  switch (status) {
    case 'running':
      return { label: 'Running', tone: 'status-running' };
    case 'completed':
      return { label: 'Done', tone: 'status-verified' };
    case 'partial':
      return { label: 'Partial', tone: 'status-paused' };
    case 'failed':
      return { label: 'Failed', tone: 'status-failed' };
    case 'fatal_error':
      return { label: 'Halted', tone: 'status-failed' };
    default:
      return { label: 'Queued', tone: 'status-neutral' };
  }
}

function TaskRow({ task, index }: { task: ResearchTask; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const meta = taskStatusMeta(task.status);

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="pt-0.5">
          <TaskStatusIcon status={task.status} />
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-xs text-subtle-foreground shrink-0">
              {String(index + 1).padStart(2, '0')}
            </span>
            <p className="text-sm font-medium text-foreground leading-snug">
              {task.objective}
            </p>
          </div>
          {!expanded && task.search_query && (
            <p className="font-mono text-xs text-muted-foreground truncate">
              {task.search_query}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 pt-0.5">
          {task.evidence_count > 0 && (
            <span className="font-mono text-[11px] text-muted-foreground">
              {task.evidence_count} ev
            </span>
          )}
          <Badge tone={meta.tone}>{meta.label}</Badge>
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-border bg-surface-sunken/70 px-4 py-3 space-y-3 text-[13px]">
          {task.search_query && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Query</p>
              <p className="font-mono text-xs text-foreground break-words">
                {task.search_query}
              </p>
            </div>
          )}

          {task.findings && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Findings</p>
              <p className="text-[13px] leading-[20px] text-foreground">
                {task.findings}
              </p>
            </div>
          )}

          {task.error_message && (
            <div className="rounded-lg border border-status-failed/30 bg-status-failed-soft px-3 py-2 text-xs text-status-failed">
              {task.error_message}
            </div>
          )}

          {task.unanswered_questions.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-status-paused">
                Open questions
              </p>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {task.unanswered_questions.map((q, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-status-paused shrink-0">·</span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!task.findings && !task.error_message && task.status === 'pending' && (
            <p className="text-xs text-subtle-foreground">
              Waiting in queue…
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function ResearchPlanView({
  projectId,
  runId,
  pollingInterval = 3000,
  initialPlan,
}: ResearchPlanViewProps) {
  const [plan, setPlan] = useState<ResearchPlan | null>(initialPlan ?? null);
  const [loading, setLoading] = useState(initialPlan === undefined);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (initialPlan !== undefined) {
      setPlan(initialPlan);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchPlan() {
      try {
        const data = await getPlan(projectId, runId);
        if (!cancelled) {
          setPlan(data);
          setLoading(false);
          setNotFound(false);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const status = (err as { status?: number })?.status;
          if (status === 404) {
            setNotFound(true);
          }
          setLoading(false);
        }
      }
    }

    fetchPlan();
    const interval = setInterval(fetchPlan, pollingInterval);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [projectId, runId, pollingInterval, initialPlan]);

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <p className="text-xs font-medium text-muted-foreground">
          Loading research plan…
        </p>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-12 rounded-lg border border-border bg-surface-sunken ares-skeleton"
            />
          ))}
        </div>
      </div>
    );
  }

  if (notFound || !plan) {
    return (
      <div className="rounded-xl border border-border bg-card py-8 px-4 text-center">
        <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 text-primary animate-spin" />
          <span>Planner is decomposing research objectives…</span>
        </div>
      </div>
    );
  }

  const completedCount = plan.tasks.filter((t) =>
    ['completed', 'partial'].includes(t.status),
  ).length;

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <h3 className="text-[15px] font-medium text-foreground">
            Research plan
          </h3>
          {plan.plan_version > 1 && (
            <Badge tone="neutral" className="font-mono text-[11px]">
              v{plan.plan_version}
            </Badge>
          )}
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          {completedCount}/{plan.tasks.length} tasks
        </span>
      </div>

      {plan.objectives.length > 0 && (
        <ul className="space-y-1.5 rounded-lg border border-border bg-surface-sunken/70 px-3.5 py-3 text-[13px] text-muted-foreground">
          {plan.objectives.map((obj, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="font-mono text-xs text-subtle-foreground mt-0.5 shrink-0">
                {i + 1}.
              </span>
              <span className="leading-snug text-foreground">{obj}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2">
        {plan.tasks.map((task, idx) => (
          <TaskRow key={task.id} task={task} index={idx} />
        ))}
      </div>
    </div>
  );
}
