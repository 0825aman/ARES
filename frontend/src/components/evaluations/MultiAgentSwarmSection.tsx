'use client';

import { CheckCircle2, Users } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getAgentStyle } from '@/lib/constants/agentTokens';
import type { AgentScorecard, MultiAgentSystemMetrics } from '@/lib/types/evaluation';
import { cn } from '@/lib/utils/cn';
import { EvalSectionHeader } from './EvalPrimitives';

interface MultiAgentSwarmSectionProps {
  metrics: MultiAgentSystemMetrics;
  liveAgentScorecards?: Record<string, AgentScorecard> | null;
}

export function MultiAgentSwarmSection({
  metrics,
  liveAgentScorecards,
}: MultiAgentSwarmSectionProps) {
  const swarmHighLevel = [
    {
      label: 'End-to-end completion',
      value: `${(metrics.end_to_end_completion_rate * 100).toFixed(1)}%`,
      sub: '4-agent graph completion',
    },
    {
      label: 'Supervisor routing',
      value: `${(metrics.supervisor_agent_accuracy * 100).toFixed(1)}%`,
      sub: 'Optimal stage transitions',
    },
    {
      label: 'Conflict resolution',
      value: `${(metrics.conflict_resolution_rate * 100).toFixed(1)}%`,
      sub: 'Contradiction reconciliation',
    },
    {
      label: 'Inter-agent consistency',
      value: `${(metrics.inter_agent_consistency * 100).toFixed(1)}%`,
      sub: 'Researcher–Critic agreement',
    },
    {
      label: 'Task distribution',
      value: `${(metrics.task_distribution_efficiency * 100).toFixed(1)}%`,
      sub: 'Balanced swarm workload',
    },
    {
      label: 'State handoffs',
      value: `${(metrics.communication_success_rate * 100).toFixed(1)}%`,
      sub: 'Clean payload retention',
    },
  ];

  const agentEntries = Object.entries(
    liveAgentScorecards && Object.keys(liveAgentScorecards).length > 0
      ? liveAgentScorecards
      : metrics.agents,
  );

  return (
    <div className="space-y-4">
      <EvalSectionHeader
        icon={Users}
        title="Multi-agent swarm evaluation"
        description="Orchestration fidelity, contradiction resolution, and per-agent performance scorecards."
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {swarmHighLevel.map((m) => (
          <Card key={m.label} className="p-3.5 space-y-1">
            <span className="block text-xs text-muted-foreground truncate">
              {m.label}
            </span>
            <div className="font-mono text-[20px] font-medium text-foreground tabular-nums">
              {m.value}
            </div>
            <span className="block text-[11px] text-subtle-foreground truncate">
              {m.sub}
            </span>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {agentEntries.map(([agentKey, agent]) => {
          const style = getAgentStyle(agentKey, agent.agent_name);

          return (
            <Card key={agentKey} className="p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn('h-2.5 w-2.5 shrink-0 rounded-full', style.dotClass)}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-foreground truncate">
                      {agent.agent_name}
                    </span>
                  </div>
                  <Badge tone={style.badgeTone}>
                    <span className="font-mono tabular-nums">
                      {(agent.accuracy_score * 100).toFixed(0)}% acc
                    </span>
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  {agent.role_description}
                </p>

                <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-sunken p-2.5 text-xs">
                  <div>
                    <span className="block text-[11px] text-subtle-foreground">Tasks</span>
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {agent.tasks_processed}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-subtle-foreground">Success</span>
                    <span className="font-mono font-medium text-status-verified tabular-nums">
                      {(agent.success_rate * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-subtle-foreground">Latency</span>
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {agent.avg_latency_seconds}s
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-subtle-foreground">Tokens</span>
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {agent.token_usage.toLocaleString()}
                    </span>
                  </div>
                </div>

                {agent.key_strengths.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-subtle-foreground">
                      Strengths
                    </span>
                    {agent.key_strengths.map((strength, idx) => (
                      <div key={idx} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-verified" />
                        <span>{strength}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {agent.areas_for_improvement.length > 0 && (
                <div className="border-t border-border pt-2.5 text-xs text-muted-foreground">
                  <span className="text-subtle-foreground">Focus area: </span>
                  <span className="text-foreground">{agent.areas_for_improvement[0]}</span>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
