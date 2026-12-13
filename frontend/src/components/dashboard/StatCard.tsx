import { cn } from '@/lib/utils/cn';

interface StatCardProps {
  label: string;
  value: number | string;
  subtext?: string;
  liveDot?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtext,
  liveDot = false,
  className,
}: StatCardProps) {
  return (
    <div className={cn('px-5 py-4 space-y-1 bg-card', className)}>
      <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
        {liveDot && (
          <span className="radar-pulse shrink-0" aria-hidden="true">
            <span className="ping bg-primary" />
            <span className="dot bg-primary" />
          </span>
        )}
        <span className="truncate">{label}</span>
      </div>

      <p className="text-[32px] leading-[40px] sm:text-[36px] sm:leading-[44px] font-medium tracking-[-0.02em] text-foreground tabular-nums">
        {value}
      </p>

      {subtext && (
        <p className="text-xs text-subtle-foreground truncate">{subtext}</p>
      )}
    </div>
  );
}
