'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { getAgentStyle } from '@/lib/constants/agentTokens';
import type { AgentTokenUsage } from '@/lib/types/token';
import { cn } from '@/lib/utils/cn';

interface AgentDistributionDonutProps {
  agents: AgentTokenUsage[];
  totalTokens: number;
}

function formatCompactTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`;
  if (tokens >= 1_000) return `${Math.round(tokens / 1_000)}K`;
  return tokens.toLocaleString();
}

export function AgentDistributionDonut({
  agents,
  totalTokens,
}: AgentDistributionDonutProps) {
  const [hoveredAgent, setHoveredAgent] = useState<AgentTokenUsage | null>(null);

  const size = 180;
  const strokeWidth = 13;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const activeCount = agents.filter((a) => a.percentage > 0).length;
  const gapPx = activeCount > 1 ? 4 : 0;

  let accumulatedPercent = 0;
  const slices = agents.map((agent) => {
    const rawLen = (agent.percentage / 100) * circumference;
    const drawLen = Math.max(rawLen - gapPx, agent.percentage > 0 ? 2 : 0);
    const strokeDasharray = `${drawLen} ${circumference}`;
    const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
    accumulatedPercent += agent.percentage;
    return {
      agent,
      style: getAgentStyle(agent.agent, agent.label),
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const hoveredStyle = hoveredAgent
    ? getAgentStyle(hoveredAgent.agent, hoveredAgent.label)
    : null;

  return (
    <Card className="h-full p-5 flex flex-col justify-between space-y-4">
      <div className="border-b border-border pb-4 space-y-0.5">
        <h2 className="text-[15px] font-medium text-foreground">
          Agent token allocation
        </h2>
        <p className="text-[13px] text-muted-foreground">
          Proportional token share across planner, researcher, supervisor, and critic stages.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 relative flex items-center justify-center">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            role="img"
            aria-label="Agent token allocation ring"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="hsl(var(--surface-sunken))"
              strokeWidth={strokeWidth}
            />

            {slices.map(({ agent, style, strokeDasharray, strokeDashoffset }) => {
              const isHovered = hoveredAgent?.agent === agent.agent;
              return (
                <circle
                  key={agent.agent}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={style.cssColor}
                  strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="cursor-pointer transition-[stroke-width] duration-150"
                  onMouseEnter={() => setHoveredAgent(agent)}
                  onMouseLeave={() => setHoveredAgent(null)}
                />
              );
            })}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            {hoveredAgent && hoveredStyle ? (
              <>
                <span className={cn('text-xs font-medium', hoveredStyle.textClass)}>
                  {hoveredStyle.label}
                </span>
                <span className="font-mono text-[26px] font-medium leading-tight text-foreground tabular-nums">
                  {hoveredAgent.percentage}%
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {formatCompactTokens(hoveredAgent.tokens)} tok
                </span>
              </>
            ) : (
              <>
                <span className="text-xs text-muted-foreground">Swarm total</span>
                <span className="font-mono text-[26px] font-medium leading-tight text-foreground tabular-nums">
                  {formatCompactTokens(totalTokens)}
                </span>
                <span className="text-xs text-subtle-foreground">
                  {agents.length} agents
                </span>
              </>
            )}
          </div>
        </div>

        <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {agents.map((agent) => {
            const style = getAgentStyle(agent.agent, agent.label);
            const isHovered = hoveredAgent?.agent === agent.agent;
            return (
              <div
                key={agent.agent}
                onMouseEnter={() => setHoveredAgent(agent)}
                onMouseLeave={() => setHoveredAgent(null)}
                className={cn(
                  'rounded-lg border px-3 py-2.5 transition-colors duration-150 cursor-pointer',
                  isHovered
                    ? 'border-border-strong bg-accent'
                    : 'border-border bg-surface-sunken',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn('h-2.5 w-2.5 shrink-0 rounded-full', style.dotClass)}
                      aria-hidden="true"
                    />
                    <span className="text-[13.5px] font-medium text-foreground truncate">
                      {style.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs shrink-0">
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {agent.calls} calls
                    </span>
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {agent.tokens.toLocaleString()} ({agent.percentage}%)
                    </span>
                  </div>
                </div>
                {agent.description && (
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
                    {agent.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
