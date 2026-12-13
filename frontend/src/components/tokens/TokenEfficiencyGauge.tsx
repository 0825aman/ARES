'use client';

import { CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { getModelRampStyle } from '@/lib/constants/agentTokens';
import type { ModelTokenUsage } from '@/lib/types/token';
import { cn } from '@/lib/utils/cn';

interface TokenEfficiencyGaugeProps {
  efficiencyScore: number;
  models: ModelTokenUsage[];
  totalTokens: number;
}

export function TokenEfficiencyGauge({
  efficiencyScore,
  models,
  totalTokens,
}: TokenEfficiencyGaugeProps) {
  const size = 188;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const arcLength = Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, efficiencyScore));
  const fillOffset = arcLength * (1 - clampedScore / 100);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
      {/* Efficiency Gauge Card */}
      <Card className="p-5 flex flex-col justify-between space-y-4">
        <div className="border-b border-border pb-3 space-y-0.5">
          <h2 className="text-[15px] font-medium text-foreground">
            Cognitive grounding efficiency
          </h2>
          <p className="text-xs text-muted-foreground">
            Proportion of tokens contributing directly to verified citations.
          </p>
        </div>

        <div className="flex flex-col items-center justify-center py-2">
          <svg
            width={size}
            height={size / 2 + 16}
            viewBox={`0 0 ${size} ${size / 2 + 16}`}
            role="img"
            aria-label={`Grounding efficiency ${clampedScore}%`}
          >
            <path
              d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
              fill="transparent"
              stroke="hsl(var(--surface-sunken))"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
            <path
              d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
              fill="transparent"
              stroke="hsl(var(--primary))"
              strokeWidth={strokeWidth}
              strokeDasharray={arcLength}
              strokeDashoffset={fillOffset}
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-700 ease-out"
            />
          </svg>

          <div className="-mt-3 text-center">
            <span className="font-mono text-[32px] font-medium leading-none text-foreground tabular-nums">
              {clampedScore}%
            </span>
            <p className="mt-1 text-xs text-muted-foreground">
              Grounding efficiency index
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
          <span>Target benchmark: &gt;85%</span>
          <span className="inline-flex items-center gap-1 font-medium text-status-verified">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {clampedScore >= 85 ? 'Above target' : 'Tracked'}
          </span>
        </div>
      </Card>

      {/* Model Usage Breakdown (teal + neutral ramp, no hardcoded failover copy) */}
      <Card className="p-5 flex flex-col justify-between space-y-4">
        <div className="border-b border-border pb-3 space-y-0.5">
          <h2 className="text-[15px] font-medium text-foreground">
            Model token split
          </h2>
          <p className="text-xs text-muted-foreground">
            Reported token volume attributed by recorded model endpoint.
          </p>
        </div>

        <div className="space-y-3 flex-1">
          {models.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              No per-model usage records returned.
            </p>
          ) : (
            models.map((m, idx) => {
              const ramp = getModelRampStyle(idx);
              const pct = Math.max(0, Math.min(100, m.percentage));
              return (
                <div key={m.model} className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', ramp.bgClass)}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <span className="block font-mono font-medium text-foreground break-words">
                          {m.model}
                        </span>
                        {m.tier && (
                          <span className="block text-[11px] text-subtle-foreground">
                            {m.tier}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums pt-0.5">
                      <span className="text-muted-foreground">
                        {(m.tokens / 1000).toFixed(0)}K
                      </span>
                      <span className="font-medium text-foreground">{pct}%</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-sunken">
                    <div
                      style={{ width: `${pct}%` }}
                      className={cn(
                        'h-full rounded-full transition-[width] duration-500 ease-out',
                        ramp.bgClass,
                      )}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
          <span>Recorded total</span>
          <span className="font-mono font-medium text-foreground tabular-nums">
            {totalTokens.toLocaleString()} tok
          </span>
        </div>
      </Card>
    </div>
  );
}
