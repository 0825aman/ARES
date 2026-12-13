'use client';

import { cn } from '@/lib/utils/cn';

interface SSEConnectionIndicatorProps {
  connected: boolean;
  className?: string;
}

/**
 * Compact SSE status dot + label displayed right-aligned in the workspace tab bar.
 */
export function SSEConnectionIndicator({
  connected,
  className,
}: SSEConnectionIndicatorProps) {
  return (
    <div className={cn('inline-flex items-center gap-1.5 text-xs', className)}>
      <span className="radar-pulse shrink-0" aria-hidden="true">
        {connected && <span className="ping bg-status-verified" />}
        <span
          className={cn(
            'dot',
            connected ? 'bg-status-verified' : 'bg-status-paused',
          )}
        />
      </span>
      <span className="text-muted-foreground">
        {connected ? 'Live' : 'Reconnecting'}
      </span>
    </div>
  );
}
