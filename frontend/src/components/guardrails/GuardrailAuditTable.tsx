'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { GuardrailAuditEntry } from '@/lib/types/guardrails';
import { cn } from '@/lib/utils/cn';

interface GuardrailAuditTableProps {
  entries: GuardrailAuditEntry[];
  onRefresh: () => void;
  refreshing?: boolean;
}

type DecisionFilter = 'all' | 'pass' | 'intervened';

function getDecisionMeta(decision: string): {
  tone: 'status-verified' | 'status-paused' | 'status-failed' | 'status-neutral';
  icon: React.ComponentType<{ className?: string }>;
} {
  const d = decision.toUpperCase();
  if (d === 'PASS' || d === 'ALLOWED') {
    return { tone: 'status-verified', icon: CheckCircle2 };
  }
  if (d === 'FLAG' || d === 'INVALID') {
    return { tone: 'status-paused', icon: AlertTriangle };
  }
  if (d === 'BLOCK' || d === 'DENIED') {
    return { tone: 'status-failed', icon: XCircle };
  }
  return { tone: 'status-neutral', icon: ShieldAlert };
}

function summarizeDetails(details: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(details)) {
    if (v === null || v === undefined) continue;
    if (Array.isArray(v)) {
      if (v.length > 0) parts.push(`${k}: ${v.join(', ')}`);
    } else if (typeof v === 'number') {
      parts.push(`${k}: ${Number.isInteger(v) ? v : Number(v.toFixed(2))}`);
    } else if (typeof v === 'object') {
      parts.push(`${k}: ${JSON.stringify(v)}`);
    } else {
      parts.push(`${k}: ${String(v)}`);
    }
  }
  return parts.length > 0 ? parts.join(' · ') : 'No additional attributes';
}

export function GuardrailAuditTable({
  entries,
  onRefresh,
  refreshing = false,
}: GuardrailAuditTableProps) {
  const [filter, setFilter] = useState<DecisionFilter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return entries;
    if (filter === 'pass') {
      return entries.filter((e) =>
        ['PASS', 'ALLOWED'].includes(e.decision.toUpperCase()),
      );
    }
    return entries.filter(
      (e) => !['PASS', 'ALLOWED'].includes(e.decision.toUpperCase()),
    );
  }, [entries, filter]);

  return (
    <Card className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-[15.5px] font-medium text-foreground">
            Guardrail audit trail
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Latest 50 validation decisions recorded in memory by ethical and security interceptors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter audit events by decision"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-sunken p-1"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'pass', label: 'Passed' },
                { id: 'intervened', label: 'Blocked / Flagged' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                aria-pressed={filter === opt.id}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  filter === opt.id
                    ? 'bg-card text-foreground border border-border'
                    : 'text-muted-foreground hover:text-foreground border border-transparent',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            disabled={refreshing}
            className="gap-1.5"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-sunken px-4 py-10 text-center space-y-1.5">
          <p className="text-sm font-medium text-foreground">
            {entries.length === 0
              ? 'No audit events recorded yet'
              : 'No events match this decision filter'}
          </p>
          <p className="text-xs text-muted-foreground">
            {entries.length === 0
              ? 'Run a check in the Validation playground or start a research mission to log live audit entries.'
              : 'Switch back to All to inspect every recorded decision.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table view (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                  <th className="py-2.5 pr-4">Timestamp</th>
                  <th className="py-2.5 pr-4">Layer</th>
                  <th className="py-2.5 pr-4">Event</th>
                  <th className="py-2.5 pr-4">Decision</th>
                  <th className="py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80 text-xs">
                {filtered.map((entry, idx) => {
                  const meta = getDecisionMeta(entry.decision);
                  const Icon = meta.icon;
                  return (
                    <tr
                      key={`${entry.timestamp}-${idx}`}
                      className="transition-colors hover:bg-accent/50"
                    >
                      <td className="py-3 pr-4 font-mono text-muted-foreground whitespace-nowrap tabular-nums">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="py-3 pr-4 font-medium text-foreground capitalize whitespace-nowrap">
                        {entry.guardrail_type}
                      </td>
                      <td className="py-3 pr-4 font-mono text-muted-foreground whitespace-nowrap">
                        {entry.event_type}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <Badge tone={meta.tone}>
                          <Icon className="h-3 w-3" />
                          <span>{entry.decision}</span>
                        </Badge>
                      </td>
                      <td className="py-3 text-muted-foreground break-words max-w-md">
                        {summarizeDetails(entry.details)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked rows (< md) */}
          <div className="space-y-2.5 md:hidden">
            {filtered.map((entry, idx) => {
              const meta = getDecisionMeta(entry.decision);
              const Icon = meta.icon;
              return (
                <div
                  key={`${entry.timestamp}-mobile-${idx}`}
                  className="rounded-lg border border-border bg-surface-sunken p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={meta.tone}>
                      <Icon className="h-3 w-3" />
                      <span>{entry.decision}</span>
                    </Badge>
                    <span className="font-mono text-subtle-foreground tabular-nums">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground capitalize">
                      {entry.guardrail_type}
                    </span>
                    <span className="font-mono text-muted-foreground">
                      {entry.event_type}
                    </span>
                  </div>
                  <p className="text-muted-foreground break-words">
                    {summarizeDetails(entry.details)}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Card>
  );
}
