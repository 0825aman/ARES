import type { LucideIcon } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils/cn';

interface EvalSectionHeaderProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function EvalSectionHeader({
  icon: Icon,
  title,
  description,
}: EvalSectionHeaderProps) {
  return (
    <div className="space-y-1 border-b border-border pb-3.5">
      <h2 className="flex items-center gap-2 text-[15.5px] font-medium text-foreground">
        <Icon className="h-4 w-4 shrink-0 text-primary" />
        <span>{title}</span>
      </h2>
      <p className="text-[13px] text-muted-foreground">{description}</p>
    </div>
  );
}

interface EvalBarRowProps {
  label: string;
  valuePct: number;
  tone?: 'primary' | 'verified' | 'paused' | 'failed';
  detail?: string;
}

export function EvalBarRow({
  label,
  valuePct,
  tone = 'primary',
  detail,
}: EvalBarRowProps) {
  const clamped = Math.max(0, Math.min(100, valuePct));
  const indicatorClass =
    tone === 'verified'
      ? 'bg-status-verified'
      : tone === 'paused'
        ? 'bg-status-paused'
        : tone === 'failed'
          ? 'bg-status-failed'
          : 'bg-primary';

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-foreground font-medium truncate">{label}</span>
        <span className="font-mono font-medium text-foreground tabular-nums shrink-0">
          {clamped.toFixed(1)}%
        </span>
      </div>
      <Progress value={clamped} indicatorClassName={indicatorClass} />
      {detail && <p className="text-[11px] text-subtle-foreground">{detail}</p>}
    </div>
  );
}

export function cnCardHover() {
  return cn('rounded-xl border border-border bg-card p-4 transition-colors duration-150 hover:border-border-strong');
}
