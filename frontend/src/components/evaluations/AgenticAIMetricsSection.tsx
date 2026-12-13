'use client';

import {
  Bot,
  CheckCircle,
  Compass,
  Cpu,
  GitFork,
  Network,
  Repeat,
  Wrench,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { AgenticMetrics } from '@/lib/types/evaluation';
import { EvalSectionHeader } from './EvalPrimitives';

interface AgenticAIMetricsSectionProps {
  metrics: AgenticMetrics;
}

export function AgenticAIMetricsSection({ metrics }: AgenticAIMetricsSectionProps) {
  const agenticItems = [
    {
      title: 'Task completion rate',
      value: (metrics.task_completion_rate * 100).toFixed(1),
      icon: CheckCircle,
      desc: 'Proportion of planned subtasks successfully completed across runs.',
      tag: 'Completion',
    },
    {
      title: 'Goal achievement',
      value: (metrics.goal_achievement * 100).toFixed(1),
      icon: Compass,
      desc: 'How reliably the swarm addresses the core user question end-to-end.',
      tag: 'Objective',
    },
    {
      title: 'Tool call accuracy',
      value: (metrics.tool_call_accuracy * 100).toFixed(1),
      icon: Wrench,
      desc: 'Role-authorized tool selection without RBAC boundary errors.',
      tag: 'RBAC',
    },
    {
      title: 'Tool execution success',
      value: (metrics.tool_execution_success_rate * 100).toFixed(1),
      icon: Cpu,
      desc: 'Percentage of search and document fetch calls completing cleanly.',
      tag: 'Reliability',
    },
    {
      title: 'Planning accuracy',
      value: (metrics.planning_accuracy * 100).toFixed(1),
      icon: GitFork,
      desc: 'Granularity and dependency coherence of task decomposition.',
      tag: 'DAG',
    },
    {
      title: 'Reasoning quality',
      value: (metrics.reasoning_quality * 100).toFixed(1),
      icon: Bot,
      desc: 'Consistency between extracted evidence claims and synthesis.',
      tag: 'Coherence',
    },
    {
      title: 'Agent coordination',
      value: (metrics.agent_coordination * 100).toFixed(1),
      icon: Network,
      desc: 'Balanced workload division across active swarm stages.',
      tag: 'Coordination',
    },
    {
      title: 'Handoff accuracy',
      value: (metrics.handoff_accuracy * 100).toFixed(1),
      icon: GitFork,
      desc: 'State integrity across Planner, Researcher, Supervisor, and Critic hops.',
      tag: 'Handoffs',
    },
    {
      title: 'Loop prevention',
      value: (metrics.loop_detection_score * 100).toFixed(1),
      icon: Repeat,
      desc: 'Run stability without redundant cycles or iteration lockups.',
      tag: 'Guards',
    },
  ];

  return (
    <div className="space-y-4">
      <EvalSectionHeader
        icon={Bot}
        title="Agentic execution metrics"
        description="Autonomous task planning, authorized tool selection, state handoffs, and loop control."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {agenticItems.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="h-4 w-4 shrink-0 text-primary" />
                  <span className="text-sm font-medium text-foreground truncate">
                    {item.title}
                  </span>
                </div>
                <Badge tone="neutral">{item.tag}</Badge>
              </div>
              <div className="font-mono text-[24px] font-medium text-foreground tabular-nums">
                {item.value}
                <span className="ml-0.5 text-xs text-muted-foreground">%</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {item.desc}
              </p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
