'use client';

import { BookOpen, Clock, FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { TokenSummaryResponse } from '@/lib/types/token';

interface TokenOverviewCardsProps {
  data: TokenSummaryResponse;
}

function formatCompactTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`;
  if (tokens >= 1_000) return `${Math.round(tokens / 1_000)}K`;
  return tokens.toLocaleString();
}

export function TokenOverviewCards({ data }: TokenOverviewCardsProps) {
  const kpis = [
    {
      label: 'Total tokens used',
      value: data.total_tokens.toLocaleString(),
      sub: `${formatCompactTokens(data.total_tokens)} cumulative across sessions`,
      liveDot: true,
    },
    {
      label: 'LLM invocations',
      value: data.total_llm_calls.toLocaleString(),
      sub: `${data.total_runs} runs · ~${data.avg_tokens_per_run.toLocaleString()} tok/run`,
    },
    {
      label: 'Est. compute value',
      value: `$${data.estimated_cost_usd.toFixed(3)}`,
      sub: `+$${data.equivalents.savings_usd} estimated savings vs commercial`,
    },
    {
      label: 'Grounded token ratio',
      value: `${data.efficiency_score}%`,
      sub: 'Citation-contributing token share',
    },
  ];

  const equivalents = [
    {
      icon: FileText,
      value: data.equivalents.pages_read.toLocaleString(),
      unit: 'pages',
      desc: 'Dense literature equivalent read',
    },
    {
      icon: BookOpen,
      value: data.equivalents.books_synthesized.toLocaleString(),
      unit: 'books',
      desc: 'Knowledge volumes synthesized',
    },
    {
      icon: Clock,
      value: data.equivalents.reading_hours_saved.toLocaleString(),
      unit: 'hours',
      desc: 'Estimated manual reading saved',
    },
  ];

  return (
    <div className="space-y-4">
      {/* 4-column hairline KPI strip */}
      <div className="rounded-xl border border-border bg-card overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
        {kpis.map((item) => (
          <div key={item.label} className="px-5 py-4 space-y-1.5">
            <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
              {item.liveDot && (
                <span className="radar-pulse" aria-hidden="true">
                  <span className="ping bg-primary" />
                  <span className="dot bg-primary" />
                </span>
              )}
              <span>{item.label}</span>
            </div>
            <div className="font-mono text-[32px] sm:text-[34px] font-medium leading-[40px] tracking-[-0.02em] text-foreground tabular-nums">
              {item.value}
            </div>
            <p className="text-xs text-subtle-foreground truncate">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Prompt vs Completion Allocation */}
      <Card className="p-5 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-medium text-foreground">
              Prompt vs. completion allocation
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Share of tokens spent ingesting retrieved context compared with synthesized output.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden="true" />
              <span>Prompt</span>
              <span className="font-mono font-medium text-foreground tabular-nums">
                {data.prompt_ratio}%
              </span>
              <span className="font-mono text-subtle-foreground tabular-nums">
                ({formatCompactTokens(data.prompt_tokens)})
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-muted-foreground" aria-hidden="true" />
              <span>Completion</span>
              <span className="font-mono font-medium text-foreground tabular-nums">
                {data.completion_ratio}%
              </span>
              <span className="font-mono text-subtle-foreground tabular-nums">
                ({formatCompactTokens(data.completion_tokens)})
              </span>
            </span>
          </div>
        </div>

        <div
          role="img"
          aria-label={`Prompt ${data.prompt_ratio}%, Completion ${data.completion_ratio}%`}
          className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-sunken border border-border/70"
        >
          <div
            style={{ width: `${data.prompt_ratio}%` }}
            className="h-full bg-primary transition-[width] duration-500 ease-out"
            title={`Prompt tokens: ${data.prompt_tokens.toLocaleString()} (${data.prompt_ratio}%)`}
          />
          <div
            style={{ width: `${data.completion_ratio}%` }}
            className="h-full bg-muted-foreground/70 transition-[width] duration-500 ease-out"
            title={`Completion tokens: ${data.completion_tokens.toLocaleString()} (${data.completion_ratio}%)`}
          />
        </div>
      </Card>

      {/* Research Equivalents hairline row */}
      <div className="rounded-xl border border-border bg-card overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
        {equivalents.map((eq) => {
          const Icon = eq.icon;
          return (
            <div key={eq.unit} className="flex items-center gap-3.5 px-5 py-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-sunken text-muted-foreground">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-[19px] font-medium text-foreground tabular-nums">
                    {eq.value}
                  </span>
                  <span className="text-xs text-muted-foreground">{eq.unit}</span>
                </div>
                <p className="text-xs text-subtle-foreground truncate">{eq.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
