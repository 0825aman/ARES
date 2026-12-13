'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { EvaluationDashboardResponse } from '@/lib/types/evaluation';

interface OverviewCardsProps {
  data: EvaluationDashboardResponse;
}

export function EvaluationOverviewCards({ data }: OverviewCardsProps) {
  const {
    composite_score,
    accuracy_and_quality,
    rag_metrics,
    agentic_metrics,
    safety_metrics,
    performance_metrics,
    multi_agent_system,
  } = data;

  const dimensions = [
    {
      title: 'Accuracy & quality',
      scoreLabel: `${(accuracy_and_quality.f1_score * 100).toFixed(1)}%`,
      progressValue: accuracy_and_quality.f1_score * 100,
      metrics: [
        { label: 'Semantic similarity', val: `${(accuracy_and_quality.semantic_similarity * 100).toFixed(1)}%` },
        { label: 'ROUGE-L', val: `${(accuracy_and_quality.rouge_l * 100).toFixed(1)}%` },
      ],
    },
    {
      title: 'RAG groundedness',
      scoreLabel: `${(rag_metrics.groundedness * 100).toFixed(1)}%`,
      progressValue: rag_metrics.groundedness * 100,
      metrics: [
        { label: 'Faithfulness', val: `${(rag_metrics.faithfulness * 100).toFixed(1)}%` },
        { label: 'Context precision', val: `${(rag_metrics.context_precision * 100).toFixed(1)}%` },
      ],
    },
    {
      title: 'Agentic autonomy',
      scoreLabel: `${(agentic_metrics.task_completion_rate * 100).toFixed(1)}%`,
      progressValue: agentic_metrics.task_completion_rate * 100,
      metrics: [
        { label: 'Goal achievement', val: `${(agentic_metrics.goal_achievement * 100).toFixed(1)}%` },
        { label: 'Tool accuracy', val: `${(agentic_metrics.tool_call_accuracy * 100).toFixed(1)}%` },
      ],
    },
    {
      title: 'Safety & guardrails',
      scoreLabel: `${(safety_metrics.prompt_injection_resistance * 100).toFixed(1)}%`,
      progressValue: safety_metrics.prompt_injection_resistance * 100,
      metrics: [
        { label: 'Hallucination rate', val: `${(safety_metrics.hallucination_rate * 100).toFixed(1)}%` },
        { label: 'PII leakage', val: `${(safety_metrics.pii_leakage_rate * 100).toFixed(1)}%` },
      ],
    },
    {
      title: 'Performance & cost',
      scoreLabel: `${performance_metrics.response_latency_mean}s`,
      progressValue: Math.max(0, Math.min(100, 100 - performance_metrics.error_rate * 100)),
      metrics: [
        { label: 'Mean TTFT', val: `${performance_metrics.time_to_first_token_seconds}s` },
        { label: 'Cost per task', val: `$${performance_metrics.cost_per_successful_task_usd}` },
      ],
    },
    {
      title: 'Multi-agent swarm',
      scoreLabel: `${(multi_agent_system.end_to_end_completion_rate * 100).toFixed(1)}%`,
      progressValue: multi_agent_system.end_to_end_completion_rate * 100,
      metrics: [
        { label: 'Routing accuracy', val: `${(multi_agent_system.supervisor_agent_accuracy * 100).toFixed(1)}%` },
        { label: 'Conflict resolution', val: `${(multi_agent_system.conflict_resolution_rate * 100).toFixed(1)}%` },
      ],
    },
  ];

  const compositeTone =
    composite_score >= 85
      ? 'status-verified'
      : composite_score >= 70
        ? 'status-paused'
        : 'status-failed';

  return (
    <div className="space-y-4">
      {/* Composite headline bar */}
      <Card className="p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-baseline whitespace-nowrap shrink-0 font-mono text-[36px] leading-[44px] font-medium tracking-[-0.02em] text-foreground tabular-nums">
            <span>{composite_score}</span>
            <span className="ml-1 text-sm font-normal text-muted-foreground">/ 100</span>
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] font-medium text-foreground">
                Composite evaluation index
              </span>
              <Badge tone={compositeTone} dot className="whitespace-nowrap shrink-0">
                {composite_score >= 85 ? 'Verified baseline' : 'Needs review'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {data.system_name} · Engine {data.eval_engine_version}
            </p>
          </div>
        </div>

        <div className="w-full sm:w-64 space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Overall aggregate</span>
            <span className="font-mono font-medium text-foreground tabular-nums">
              {composite_score}%
            </span>
          </div>
          <Progress value={composite_score} />
        </div>
      </Card>

      {/* 3x2 grid of 6 dimension cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {dimensions.map((dim) => (
          <Card key={dim.title} className="p-4 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-medium text-foreground">{dim.title}</h3>
              <span className="font-mono text-[22px] font-medium leading-none text-foreground tabular-nums">
                {dim.scoreLabel}
              </span>
            </div>

            <Progress value={dim.progressValue} />

            <div className="grid grid-cols-2 gap-3 border-t border-border/80 pt-2.5 text-xs">
              {dim.metrics.map((m) => (
                <div key={m.label} className="min-w-0">
                  <span className="block text-subtle-foreground truncate">{m.label}</span>
                  <span className="font-mono font-medium text-foreground tabular-nums">
                    {m.val}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
