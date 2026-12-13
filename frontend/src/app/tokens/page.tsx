'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, History, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { ApiConnectionError } from '@/components/common/ApiConnectionError';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { getTokenSummary, triggerTokenBackfill } from '@/lib/api/tokens';
import type { TokenSummaryResponse } from '@/lib/types/token';
import { TokenOverviewCards } from '@/components/tokens/TokenOverviewCards';
import { TokenPictographMatrix } from '@/components/tokens/TokenPictographMatrix';
import { TokenBurnTimelineChart } from '@/components/tokens/TokenBurnTimelineChart';
import { AgentDistributionDonut } from '@/components/tokens/AgentDistributionDonut';
import { TokenEfficiencyGauge } from '@/components/tokens/TokenEfficiencyGauge';
import { MissionTokenLeaderboard } from '@/components/tokens/MissionTokenLeaderboard';

export default function TokenTrackerPage() {
  const [data, setData] = useState<TokenSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [backfilling, setBackfilling] = useState(false);
  const [backfillOpen, setBackfillOpen] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const res = await getTokenSummary();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load token usage analytics',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleBackfillConfirm = async () => {
    setBackfilling(true);
    try {
      const res = await triggerTokenBackfill();
      toast.success(
        res.runs_backfilled > 0
          ? `Backfilled token counts for ${res.runs_backfilled} historical run${res.runs_backfilled === 1 ? '' : 's'}.`
          : 'All historical runs already had complete token counts.',
      );
      setBackfillOpen(false);
      await fetchData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to trigger token backfill.',
      );
    } finally {
      setBackfilling(false);
    }
  };

  const handleExportJSON = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ares_token_usage_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title="Token usage"
        description="Cumulative LLM consumption, multi-agent share, and run-level attribution"
      >
        <Badge tone="status-running" dot className="hidden sm:inline-flex">
          Live tracker
        </Badge>

        <AlertDialog open={backfillOpen} onOpenChange={setBackfillOpen}>
          <AlertDialogTrigger asChild>
            <Button
              variant="secondary"
              size="sm"
              disabled={loading || backfilling}
              className="gap-1.5"
            >
              <History className="h-3.5 w-3.5" />
              Backfill tokens
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Backfill historical token counts?</AlertDialogTitle>
              <AlertDialogDescription>
                Scans earlier research runs without recorded token totals and estimates usage from their stored execution records. Existing non-zero token counts are preserved.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={backfilling}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  void handleBackfillConfirm();
                }}
                disabled={backfilling}
              >
                {backfilling ? 'Backfilling...' : 'Run backfill'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleExportJSON}
          disabled={!data || loading}
          className="gap-1.5"
        >
          <Download className="h-3.5 w-3.5" />
          Export JSON
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleRefresh}
          disabled={loading || refreshing}
          className="gap-1.5"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </PageHeader>

      <div className="page-content">
        <div className="mx-auto max-w-[1200px] space-y-6 pb-12">
          {error && (
            <ApiConnectionError message={error} onRetry={fetchData} />
          )}

          {loading && !data && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-card overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="px-5 py-4 space-y-2.5">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-8 w-28" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                ))}
              </div>
              <Card className="p-5">
                <Skeleton className="h-40 w-full" />
              </Card>
              <Card className="p-5">
                <Skeleton className="h-60 w-full" />
              </Card>
            </div>
          )}

          {data && (
            <>
              <TokenOverviewCards data={data} />
              <TokenPictographMatrix data={data} />
              <TokenBurnTimelineChart timeline={data.timeline} />

              <AgentDistributionDonut
                agents={data.by_agent}
                totalTokens={data.total_tokens}
              />

              <TokenEfficiencyGauge
                efficiencyScore={data.efficiency_score}
                models={data.by_model}
                totalTokens={data.total_tokens}
              />

              <MissionTokenLeaderboard
                runs={data.top_runs}
                totalTokens={data.total_tokens}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
