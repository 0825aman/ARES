'use client';

import { Clock, DollarSign, Gauge } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { PerformanceMetrics } from '@/lib/types/evaluation';
import { EvalSectionHeader } from './EvalPrimitives';

interface PerformanceCostSectionProps {
  metrics: PerformanceMetrics;
}

export function PerformanceCostSection({ metrics }: PerformanceCostSectionProps) {
  const latencyItems = [
    { label: 'Mean', value: `${metrics.response_latency_mean}s`, tone: 'text-foreground' },
    { label: 'Median (p50)', value: `${metrics.response_latency_p50}s`, tone: 'text-status-verified' },
    { label: 'p95', value: `${metrics.response_latency_p95}s`, tone: 'text-status-paused' },
    { label: 'p99 tail', value: `${metrics.response_latency_p99}s`, tone: 'text-status-failed' },
  ];

  const costItems = [
    { label: 'Prompt tokens', value: metrics.input_tokens_total.toLocaleString() },
    { label: 'Completion tokens', value: metrics.output_tokens_total.toLocaleString() },
    { label: 'Cost per request', value: `$${metrics.cost_per_request_usd}` },
    { label: 'Cost per task', value: `$${metrics.cost_per_successful_task_usd}` },
  ];

  return (
    <div className="space-y-4">
      <EvalSectionHeader
        icon={Clock}
        title="Performance & cost metrics"
        description="Latency percentiles, time-to-first-token, throughput velocity, and estimated compute expenditure."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Gauge className="h-4 w-4 text-primary" />
              Response latency distribution
            </h3>
            <Badge tone="neutral">p50 / p95 / p99</Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {latencyItems.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border bg-surface-sunken p-3 text-center space-y-1"
              >
                <span className="block text-[11px] text-muted-foreground">{item.label}</span>
                <span className={`block font-mono text-[19px] font-medium tabular-nums ${item.tone}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <span>
              TTFT{' '}
              <strong className="font-mono font-medium text-foreground tabular-nums">
                {metrics.time_to_first_token_seconds}s
              </strong>
            </span>
            <span>
              Generation speed{' '}
              <strong className="font-mono font-medium text-foreground tabular-nums">
                {metrics.tokens_per_second} tok/s
              </strong>
            </span>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
              <DollarSign className="h-4 w-4 text-primary" />
              Token volume &amp; cost efficiency
            </h3>
            <Badge tone="status-verified">Within budget</Badge>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {costItems.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border bg-surface-sunken p-3 space-y-1"
              >
                <span className="block text-xs text-muted-foreground">{item.label}</span>
                <span className="block font-mono text-[18px] font-medium text-foreground tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <span>
              Throughput{' '}
              <strong className="font-mono font-medium text-foreground tabular-nums">
                {metrics.throughput_requests_per_minute} req/min
              </strong>
            </span>
            <span>
              Error rate{' '}
              <strong className="font-mono font-medium text-status-verified tabular-nums">
                {(metrics.error_rate * 100).toFixed(1)}%
              </strong>
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
