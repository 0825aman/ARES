'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, Play, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { ApiConnectionError } from '@/components/common/ApiConnectionError';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  getAgentScorecards,
  getEvaluationDashboard,
  runEvaluationBenchmark,
} from '@/lib/api/evaluations';
import type {
  AgentScorecard,
  EvaluationDashboardResponse,
} from '@/lib/types/evaluation';
import { EvaluationOverviewCards } from '@/components/evaluations/EvaluationOverviewCards';
import { AccuracyQualitySection } from '@/components/evaluations/AccuracyQualitySection';
import { RAGEvaluationSection } from '@/components/evaluations/RAGEvaluationSection';
import { AgenticAIMetricsSection } from '@/components/evaluations/AgenticAIMetricsSection';
import { SafetyGuardrailsSection } from '@/components/evaluations/SafetyGuardrailsSection';
import { PerformanceCostSection } from '@/components/evaluations/PerformanceCostSection';
import { MultiAgentSwarmSection } from '@/components/evaluations/MultiAgentSwarmSection';
import { CustomEvaluationPanel } from '@/components/evaluations/CustomEvaluationPanel';

const EVAL_TABS = [
  { id: 'all', label: 'All dimensions' },
  { id: 'accuracy', label: 'Accuracy' },
  { id: 'rag', label: 'RAG metrics' },
  { id: 'agentic', label: 'Agentic AI' },
  { id: 'safety', label: 'Safety' },
  { id: 'performance', label: 'Performance' },
  { id: 'multi-agent', label: 'Multi-agent' },
] as const;

export default function EvaluationsDashboardPage() {
  const [data, setData] = useState<EvaluationDashboardResponse | null>(null);
  const [agentScorecards, setAgentScorecards] = useState<Record<string, AgentScorecard> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [runningBenchmark, setRunningBenchmark] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('all');

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [dashboardRes, agentsRes] = await Promise.allSettled([
        getEvaluationDashboard(),
        getAgentScorecards(),
      ]);

      if (dashboardRes.status === 'fulfilled') {
        setData(dashboardRes.value);
      } else {
        throw dashboardRes.reason;
      }

      if (agentsRes.status === 'fulfilled') {
        setAgentScorecards(agentsRes.value.agents);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load evaluation metrics',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleRunBenchmark = async () => {
    try {
      setRunningBenchmark(true);
      const res = await runEvaluationBenchmark();
      setData(res.results);
      toast.success('Benchmark evaluation executed across all six dimensions.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to run evaluation benchmark suite';
      setError(msg);
      toast.error(msg);
    } finally {
      setRunningBenchmark(false);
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
    a.download = `ares_evaluation_metrics_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title="Evaluations"
        description="Accuracy, RAG faithfulness, agentic execution, guardrails, latency, and multi-agent scorecards"
      >
        <Badge tone="status-verified" dot className="hidden sm:inline-flex">
          {data?.eval_engine_version ? `Engine ${data.eval_engine_version}` : 'Engine v2.0'}
        </Badge>

        <Button
          variant="primary"
          size="sm"
          onClick={handleRunBenchmark}
          disabled={runningBenchmark}
          className="gap-1.5"
        >
          <Play
            className={`h-3.5 w-3.5 ${runningBenchmark ? 'animate-spin' : ''}`}
          />
          {runningBenchmark ? 'Evaluating...' : 'Run benchmark'}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing || loading}
          className="gap-1.5"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleExportJSON}
          disabled={!data}
          className="gap-1.5"
        >
          <Download className="h-3.5 w-3.5" />
          Export JSON
        </Button>
      </PageHeader>

      <div className="page-content">
        <div className="mx-auto max-w-[1200px] space-y-8 pb-12">
          {error && (
            <ApiConnectionError message={error} onRetry={fetchData} />
          )}

          {loading && !data && (
            <div className="space-y-4">
              <Card className="p-6">
                <Skeleton className="h-12 w-72" />
              </Card>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Card key={i} className="p-4 space-y-3">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-2 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </Card>
                ))}
              </div>
            </div>
          )}

          {data && (
            <>
              <EvaluationOverviewCards data={data} />

              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList aria-label="Evaluation dimensions">
                  {EVAL_TABS.map((tab) => (
                    <TabsTrigger key={tab.id} value={tab.id}>
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>

                <TabsContent value="all" className="space-y-8">
                  <AccuracyQualitySection metrics={data.accuracy_and_quality} />
                  <RAGEvaluationSection metrics={data.rag_metrics} />
                  <AgenticAIMetricsSection metrics={data.agentic_metrics} />
                  <SafetyGuardrailsSection metrics={data.safety_metrics} />
                  <PerformanceCostSection metrics={data.performance_metrics} />
                  <MultiAgentSwarmSection
                    metrics={data.multi_agent_system}
                    liveAgentScorecards={agentScorecards}
                  />
                </TabsContent>

                <TabsContent value="accuracy">
                  <AccuracyQualitySection metrics={data.accuracy_and_quality} />
                </TabsContent>

                <TabsContent value="rag">
                  <RAGEvaluationSection metrics={data.rag_metrics} />
                </TabsContent>

                <TabsContent value="agentic">
                  <AgenticAIMetricsSection metrics={data.agentic_metrics} />
                </TabsContent>

                <TabsContent value="safety">
                  <SafetyGuardrailsSection metrics={data.safety_metrics} />
                </TabsContent>

                <TabsContent value="performance">
                  <PerformanceCostSection metrics={data.performance_metrics} />
                </TabsContent>

                <TabsContent value="multi-agent">
                  <MultiAgentSwarmSection
                    metrics={data.multi_agent_system}
                    liveAgentScorecards={agentScorecards}
                  />
                </TabsContent>
              </Tabs>

              <CustomEvaluationPanel />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
