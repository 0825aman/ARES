'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatsRow } from './StatsRow';
import { RecentProjects } from './RecentProjects';
import { DashboardEmpty } from './DashboardEmpty';
import { ApiConnectionError } from '@/components/common/ApiConnectionError';
import { getProjectSummary } from '@/lib/api/projects';
import { getTokenSummary } from '@/lib/api/tokens';
import type { ProjectSummaryResponse } from '@/lib/types/project';
import type { TokenSummaryResponse } from '@/lib/types/token';

const AGENT_BAR_COLORS: Record<string, { label: string; bgClass: string }> = {
  planner: { label: 'Planner', bgClass: 'bg-agent-planner' },
  researcher: { label: 'Researcher', bgClass: 'bg-agent-researcher' },
  supervisor: { label: 'Supervisor', bgClass: 'bg-agent-supervisor' },
  critic: { label: 'Critic', bgClass: 'bg-agent-critic' },
};

function formatCompactTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`;
  if (tokens >= 1_000) return `${Math.round(tokens / 1_000)}K`;
  return tokens.toLocaleString();
}

export function DashboardClient() {
  const [summary, setSummary] = useState<ProjectSummaryResponse | null | 'loading'>('loading');
  const [tokens, setTokens] = useState<TokenSummaryResponse | null>(null);

  const loadData = () => {
    setSummary('loading');
    Promise.allSettled([getProjectSummary(), getTokenSummary()]).then(
      ([projRes, tokRes]) => {
        if (projRes.status === 'fulfilled') {
          setSummary(projRes.value);
        } else {
          setSummary(null);
        }
        if (tokRes.status === 'fulfilled') {
          setTokens(tokRes.value);
        } else {
          setTokens(null);
        }
      },
    );
  };

  useEffect(() => {
    loadData();
  }, []);

  if (summary === 'loading') {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (summary === null) {
    return <ApiConnectionError onRetry={loadData} />;
  }

  if (summary.total === 0) {
    return <DashboardEmpty />;
  }

  const agentSegments = (tokens?.by_agent ?? []).map((entry) => {
    const id = entry.agent.toLowerCase();
    const mapped = AGENT_BAR_COLORS[id];
    return {
      id,
      label: mapped?.label ?? entry.label ?? entry.agent,
      bgClass: mapped?.bgClass ?? 'bg-muted-foreground',
      percentage: entry.percentage,
      tokens: entry.tokens,
    };
  });

  return (
    <div className="space-y-8">
      <StatsRow summary={summary} />

      {/* Live Token Summary Strip */}
      {tokens && tokens.total_tokens > 0 && (
        <div className="rounded-xl border border-border bg-card px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
              <span className="font-mono font-medium text-foreground">
                {formatCompactTokens(tokens.total_tokens)} tokens
              </span>
              <span className="text-muted-foreground">
                across {tokens.total_runs} run{tokens.total_runs === 1 ? '' : 's'}
              </span>
              <span className="hidden md:inline text-border">·</span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {agentSegments.map((agent) => (
                  <span key={agent.id} className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${agent.bgClass}`}
                      aria-hidden="true"
                    />
                    <span>
                      {agent.label}{' '}
                      <span className="font-mono text-foreground">
                        {Math.round(agent.percentage)}%
                      </span>
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Proportional 4-segment bar in agent tokens */}
            <div
              className="flex h-1.5 w-full overflow-hidden rounded-full bg-surface-sunken gap-0.5"
              aria-hidden="true"
            >
              {agentSegments.map(
                (agent) =>
                  agent.percentage > 0 && (
                    <div
                      key={agent.id}
                      className={agent.bgClass}
                      style={{ width: `${agent.percentage}%` }}
                    />
                  ),
              )}
            </div>
          </div>

          <Link
            href="/tokens"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline shrink-0"
          >
            <span>Token analytics</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Recent Missions Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-medium text-foreground">
            Recent missions
          </h3>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/projects" className="text-primary hover:text-primary">
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <RecentProjects projects={summary.recent_projects} />
      </section>
    </div>
  );
}
