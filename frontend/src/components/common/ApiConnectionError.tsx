'use client';

import { useState } from 'react';
import { RefreshCw, ServerCrash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface ApiConnectionErrorProps {
  onRetry?: () => void | Promise<void>;
  message?: string;
}

export function ApiConnectionError({
  onRetry,
  message,
}: ApiConnectionErrorProps) {
  const [isRetrying, setIsRetrying] = useState(false);

  const isLocal =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  async function handleRetry() {
    if (!onRetry) {
      if (typeof window !== 'undefined') window.location.reload();
      return;
    }
    setIsRetrying(true);
    try {
      await onRetry();
    } finally {
      setIsRetrying(false);
    }
  }

  return (
    <div
      role="status"
      className="rounded-xl border border-status-paused/35 bg-status-paused-soft p-5 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-status-paused/35 bg-card text-status-paused">
            <ServerCrash className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              Connecting to the research backend
            </p>
            <p className="text-[13px] leading-[19px] text-muted-foreground max-w-xl">
              {message ||
                (isLocal
                  ? 'The local backend API is not responding yet. Confirm Uvicorn is running on 127.0.0.1:8000 and retry.'
                  : 'Free-tier instances spin down when idle and usually wake up within 30 to 45 seconds.')}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleRetry}
          disabled={isRetrying}
          className="shrink-0 self-start sm:self-center"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRetrying ? 'animate-spin' : ''}`}
          />
          <span>{isRetrying ? 'Retrying…' : 'Retry'}</span>
        </Button>
      </div>

      {isRetrying && (
        <div className="space-y-1">
          <Progress value={65} />
          <p className="text-[11px] text-muted-foreground">
            Waiting for backend health check…
          </p>
        </div>
      )}
    </div>
  );
}
