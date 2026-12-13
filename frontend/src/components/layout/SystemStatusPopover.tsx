'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils/cn';
import { getSystemHealth } from '@/lib/api/health';
import type { SystemHealthCheck } from '@/lib/types/health';

interface SystemStatusPopoverProps {
  compact?: boolean;
  className?: string;
}

export function SystemStatusPopover({
  compact = false,
  className,
}: SystemStatusPopoverProps) {
  const [health, setHealth] = useState<SystemHealthCheck | null>(null);
  const [checking, setChecking] = useState(true);

  const runCheck = useCallback(async () => {
    setChecking(true);
    const result = await getSystemHealth();
    setHealth(result);
    setChecking(false);
  }, []);

  useEffect(() => {
    let active = true;
    setChecking(true);
    getSystemHealth().then((result) => {
      if (!active) return;
      setHealth(result);
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const isHealthy = health?.ok === true;
  const isDegraded = health?.status === 'degraded';
  const isUnreachable = health?.status === 'unreachable';

  const statusLabel = checking && !health
    ? 'Checking status'
    : isHealthy
      ? 'All systems operational'
      : isDegraded
        ? 'Service degraded'
        : 'API unreachable';

  const compactLabel = checking && !health
    ? 'Checking'
    : isHealthy
      ? 'Operational'
      : isDegraded
        ? 'Degraded'
        : 'Offline';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`System status: ${statusLabel}`}
          className={cn(
            'inline-flex h-8 items-center gap-2 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors duration-150 ease-out hover:border-border-strong hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
            compact && 'px-2.5',
            className,
          )}
        >
          {isDegraded ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-status-paused" aria-hidden="true" />
          ) : isUnreachable ? (
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-status-failed" aria-hidden="true" />
          ) : (
            <span className="radar-pulse shrink-0" aria-hidden="true">
              {checking && !health && (
                <span className="ping bg-primary" />
              )}
              <span
                className={cn(
                  'dot',
                  isHealthy ? 'bg-status-verified' : 'bg-muted-foreground',
                )}
              />
            </span>
          )}
          <span className="whitespace-nowrap text-muted-foreground">
            {compact ? compactLabel : statusLabel}
          </span>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-72 p-2">
        <DropdownMenuLabel className="flex items-center justify-between px-2 py-1.5 font-normal">
          <span className="text-xs font-medium text-foreground">System status</span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium',
              isHealthy && 'border-status-verified/30 bg-status-verified-soft text-status-verified',
              isDegraded && 'border-status-paused/30 bg-status-paused-soft text-status-paused',
              isUnreachable && 'border-status-failed/30 bg-status-failed-soft text-status-failed',
              !health && 'border-border bg-surface-sunken text-muted-foreground',
            )}
          >
            {isHealthy ? 'Healthy' : isDegraded ? 'Degraded' : isUnreachable ? 'Unreachable' : 'Checking'}
          </span>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <dl className="space-y-2 px-2 py-2 text-xs">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Status</dt>
            <dd className="font-mono text-foreground">{health?.status ?? '—'}</dd>
          </div>
          {health?.version !== undefined && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Version</dt>
              <dd className="font-mono text-foreground">{health.version}</dd>
            </div>
          )}
          {health?.environment !== undefined && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Environment</dt>
              <dd className="font-mono text-foreground">{health.environment}</dd>
            </div>
          )}
          {health?.database !== undefined && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Database</dt>
              <dd
                className={cn(
                  'font-mono',
                  health.database === 'ok' ? 'text-status-verified' : 'text-status-failed',
                )}
              >
                {health.database}
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Measured RTT</dt>
            <dd className="font-mono text-foreground">
              {health ? `${health.rttMs} ms` : '—'}
            </dd>
          </div>
        </dl>

        {health?.error && (
          <p className="mx-2 mb-2 rounded-lg border border-border bg-surface-sunken px-2.5 py-2 text-[11px] leading-4 text-muted-foreground">
            {health.error}
          </p>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            void runCheck();
          }}
          disabled={checking}
          className="cursor-pointer justify-between text-xs text-muted-foreground hover:text-foreground"
        >
          <span>{checking ? 'Checking endpoint…' : 'Refresh health check'}</span>
          <RefreshCw className={cn('h-3.5 w-3.5', checking && 'animate-spin')} />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
