'use client';

import { useState } from 'react';
import { Info } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { getAgentStyle } from '@/lib/constants/agentTokens';
import type { PictographBlock, TokenSummaryResponse } from '@/lib/types/token';
import { cn } from '@/lib/utils/cn';

interface TokenPictographMatrixProps {
  data: TokenSummaryResponse;
}

const FILTER_AGENTS = ['researcher', 'supervisor', 'planner', 'critic'] as const;

export function TokenPictographMatrix({ data }: TokenPictographMatrixProps) {
  const [selectedAgent, setSelectedAgent] = useState<string>('all');
  const [hoveredBlock, setHoveredBlock] = useState<PictographBlock | null>(null);

  const { blocks, quantum_size, unit_label } = data.pictograph;

  const filteredBlocks =
    selectedAgent === 'all'
      ? blocks
      : blocks.filter((b) => b.agent.toLowerCase() === selectedAgent);

  const agentCounts: Record<string, number> = {
    all: blocks.length,
    researcher: blocks.filter((b) => b.agent.toLowerCase() === 'researcher').length,
    supervisor: blocks.filter((b) => b.agent.toLowerCase() === 'supervisor').length,
    planner: blocks.filter((b) => b.agent.toLowerCase() === 'planner').length,
    critic: blocks.filter((b) => b.agent.toLowerCase() === 'critic').length,
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-[15px] font-medium text-foreground">
            Token pictograph matrix
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Each square represents{' '}
            <span className="font-mono font-medium text-foreground tabular-nums">
              {quantum_size.toLocaleString()}
            </span>{' '}
            tokens attributed to the owning agent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter pictograph by agent">
          <button
            type="button"
            onClick={() => setSelectedAgent('all')}
            aria-pressed={selectedAgent === 'all'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selectedAgent === 'all'
                ? 'border-primary/40 bg-primary-soft text-primary'
                : 'border-border bg-surface-sunken text-muted-foreground hover:text-foreground',
            )}
          >
            <span>All</span>
            <span className="font-mono text-[11px] tabular-nums">{agentCounts.all}</span>
          </button>

          {FILTER_AGENTS.map((agentKey) => {
            const style = getAgentStyle(agentKey);
            const active = selectedAgent === agentKey;
            return (
              <button
                key={agentKey}
                type="button"
                onClick={() => setSelectedAgent(agentKey)}
                aria-pressed={active}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-border-strong bg-accent text-foreground'
                    : 'border-border bg-surface-sunken text-muted-foreground hover:text-foreground',
                )}
              >
                <span className={cn('h-2 w-2 rounded-full', style.dotClass)} aria-hidden="true" />
                <span>{style.label}</span>
                <span className="font-mono text-[11px] tabular-nums">
                  {agentCounts[agentKey] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-surface-sunken p-4 space-y-4">
        {filteredBlocks.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No token blocks recorded for this filter.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {filteredBlocks.map((block) => {
              const style = getAgentStyle(block.agent, block.label);
              const isSelected = hoveredBlock?.id === block.id;
              return (
                <button
                  key={block.id}
                  type="button"
                  onMouseEnter={() => setHoveredBlock(block)}
                  onMouseLeave={() => setHoveredBlock(null)}
                  onFocus={() => setHoveredBlock(block)}
                  onBlur={() => setHoveredBlock(null)}
                  aria-label={`Block ${block.id}, ${style.label}, ${block.tokens.toLocaleString()} tokens`}
                  style={{
                    backgroundColor: style.cssSoftBg,
                    borderColor: isSelected ? style.cssColor : style.cssBorder,
                  }}
                  className={cn(
                    'flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-md border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected && 'ring-1 ring-border-strong',
                  )}
                >
                  <span
                    style={{ backgroundColor: style.cssColor }}
                    className="h-1.5 w-1.5 rounded-full"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-border/80 pt-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          {hoveredBlock ? (
            (() => {
              const style = getAgentStyle(hoveredBlock.agent, hoveredBlock.label);
              const share =
                data.total_tokens > 0
                  ? ((hoveredBlock.tokens / data.total_tokens) * 100).toFixed(2)
                  : '0.00';
              return (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-medium text-foreground tabular-nums">
                    Block #{hoveredBlock.id}
                  </span>
                  <span className="text-border-strong">·</span>
                  <span className={cn('inline-flex items-center gap-1.5 font-medium', style.textClass)}>
                    <span className={cn('h-2 w-2 rounded-full', style.dotClass)} />
                    {style.label}
                  </span>
                  <span className="text-border-strong">·</span>
                  <span className="font-mono text-foreground tabular-nums">
                    {hoveredBlock.tokens.toLocaleString()} tokens ({share}%)
                  </span>
                </div>
              );
            })()
          ) : (
            <div className="flex items-center gap-2 text-subtle-foreground">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>Hover or focus any square to inspect its token quantum.</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 text-xs">
            <span>
              Showing{' '}
              <span className="font-mono font-medium text-foreground tabular-nums">
                {filteredBlocks.length}
              </span>{' '}
              of{' '}
              <span className="font-mono font-medium text-foreground tabular-nums">
                {blocks.length}
              </span>
            </span>
            <span className="text-border-strong">·</span>
            <span className="font-mono text-muted-foreground">{unit_label}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
