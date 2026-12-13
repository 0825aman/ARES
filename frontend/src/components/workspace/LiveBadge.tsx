'use client';

interface LiveBadgeProps {
  count?: number;
  active?: boolean;
}

export function LiveBadge({ count, active = true }: LiveBadgeProps) {
  if (count === undefined || count === 0) return null;

  return (
    <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-primary-soft px-1.5 py-0 text-[11px] font-mono font-medium leading-4 text-primary">
      {active && (
        <span className="radar-pulse" aria-hidden="true">
          <span className="ping bg-primary" />
          <span className="dot bg-primary" />
        </span>
      )}
      <span>{count > 99 ? '99+' : count}</span>
    </span>
  );
}
