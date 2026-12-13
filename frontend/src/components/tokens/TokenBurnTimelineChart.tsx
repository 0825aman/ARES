'use client';

import { useState } from 'react';
import { Calendar } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { TimelinePoint } from '@/lib/types/token';
import { cn } from '@/lib/utils/cn';

interface TokenBurnTimelineChartProps {
  timeline: TimelinePoint[];
}

export function TokenBurnTimelineChart({ timeline }: TokenBurnTimelineChartProps) {
  const [mode, setMode] = useState<'cumulative' | 'daily'>('cumulative');
  const [hoveredPoint, setHoveredPoint] = useState<TimelinePoint | null>(null);

  if (!timeline || timeline.length === 0) {
    return (
      <Card className="p-6 text-center text-sm text-muted-foreground">
        No historical token timeline points recorded yet.
      </Card>
    );
  }

  const width = 800;
  const height = 220;
  const padding = { top: 20, right: 24, bottom: 32, left: 56 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const values = timeline.map((d) => (mode === 'cumulative' ? d.cumulative : d.tokens));
  const maxValue = Math.max(...values, 1000);

  const getX = (index: number) => {
    if (timeline.length === 1) return padding.left + innerWidth / 2;
    return padding.left + (index / (timeline.length - 1)) * innerWidth;
  };

  const getY = (val: number) =>
    padding.top + innerHeight - (val / maxValue) * innerHeight;

  const points = timeline.map((d, i) => {
    const val = mode === 'cumulative' ? d.cumulative : d.tokens;
    return { x: getX(i), y: getY(val), data: d };
  });

  const pathD = points.reduce(
    (acc, curr, idx) => (idx === 0 ? `M ${curr.x} ${curr.y}` : `${acc} L ${curr.x} ${curr.y}`),
    '',
  );

  const areaD =
    points.length > 0
      ? `${pathD} L ${points[points.length - 1].x} ${padding.top + innerHeight} L ${points[0].x} ${padding.top + innerHeight} Z`
      : '';

  const yTicks = [0, 0.33, 0.66, 1].map((pct) => Math.round(maxValue * pct));

  const latestPoint = hoveredPoint ?? timeline[timeline.length - 1];

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-[15px] font-medium text-foreground">
            Token burn timeline
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Historical token trajectory across research runs over time.
          </p>
        </div>

        <div
          role="group"
          aria-label="Timeline chart mode"
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-sunken p-1 self-start sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setMode('cumulative')}
            aria-pressed={mode === 'cumulative'}
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              mode === 'cumulative'
                ? 'bg-card text-foreground border border-border'
                : 'text-muted-foreground hover:text-foreground border border-transparent',
            )}
          >
            Cumulative
          </button>
          <button
            type="button"
            onClick={() => setMode('daily')}
            aria-pressed={mode === 'daily'}
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              mode === 'daily'
                ? 'bg-card text-foreground border border-border'
                : 'text-muted-foreground hover:text-foreground border border-transparent',
            )}
          >
            Daily velocity
          </button>
        </div>
      </div>

      <div className="relative space-y-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Token ${mode === 'cumulative' ? 'cumulative' : 'daily'} burn chart`}
          className="w-full h-auto overflow-visible select-none"
        >
          <defs>
            <linearGradient id="tokenBurnArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.12" />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
            </linearGradient>
          </defs>

          {yTicks.map((val, idx) => {
            const y = getY(val);
            return (
              <g key={idx}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke="hsl(var(--border))"
                  strokeOpacity="0.65"
                  strokeWidth="1"
                />
                <text
                  x={padding.left - 10}
                  y={y + 3}
                  textAnchor="end"
                  fill="hsl(var(--muted-foreground))"
                  className="font-mono text-[10px]"
                >
                  {val >= 1000 ? `${Math.round(val / 1000)}K` : val}
                </text>
              </g>
            );
          })}

          <path d={areaD} fill="url(#tokenBurnArea)" />

          <path
            d={pathD}
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((pt, idx) => {
            const isHovered = hoveredPoint?.date === pt.data.date;
            return (
              <g
                key={pt.data.date || idx}
                tabIndex={0}
                role="button"
                aria-label={`${pt.data.date}: ${pt.data.tokens.toLocaleString()} tokens, cumulative ${pt.data.cumulative.toLocaleString()}`}
                className="cursor-pointer focus:outline-none"
                onMouseEnter={() => setHoveredPoint(pt.data)}
                onMouseLeave={() => setHoveredPoint(null)}
                onFocus={() => setHoveredPoint(pt.data)}
                onBlur={() => setHoveredPoint(null)}
              >
                <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 5 : 3.5}
                  fill="hsl(var(--card))"
                  stroke="hsl(var(--primary))"
                  strokeWidth={isHovered ? 2.5 : 2}
                />
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  fill={isHovered ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))'}
                  className="font-mono text-[10px]"
                >
                  {pt.data.date.slice(5)}
                </text>
              </g>
            );
          })}
        </svg>

        {latestPoint && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-elevated">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              <span className="font-mono font-medium text-foreground">
                {latestPoint.date}
              </span>
              {!hoveredPoint && (
                <span className="text-subtle-foreground">(latest)</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
              <span>
                Runs{' '}
                <strong className="font-mono font-medium text-foreground tabular-nums">
                  {latestPoint.runs}
                </strong>
              </span>
              <span>
                Calls{' '}
                <strong className="font-mono font-medium text-foreground tabular-nums">
                  {latestPoint.calls}
                </strong>
              </span>
              <span>
                Day tokens{' '}
                <strong className="font-mono font-medium text-foreground tabular-nums">
                  {latestPoint.tokens.toLocaleString()}
                </strong>
              </span>
              <span>
                Cumulative{' '}
                <strong className="font-mono font-medium text-primary tabular-nums">
                  {latestPoint.cumulative.toLocaleString()}
                </strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
