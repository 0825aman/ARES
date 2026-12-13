'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Settings2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { ApiConnectionError } from '@/components/common/ApiConnectionError';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  getGuardrailsAuditTrail,
  getGuardrailsPolicies,
  getGuardrailsStatus,
} from '@/lib/api/guardrails';
import type {
  GuardrailAuditEntry,
  GuardrailsPoliciesResponse,
  GuardrailsStatusResponse,
} from '@/lib/types/guardrails';
import { GuardrailLayersGrid } from '@/components/guardrails/GuardrailLayersGrid';
import { GuardrailPoliciesPanel } from '@/components/guardrails/GuardrailPoliciesPanel';
import { GuardrailAuditTable } from '@/components/guardrails/GuardrailAuditTable';
import { GuardrailPlayground } from '@/components/guardrails/GuardrailPlayground';

export default function GuardrailsPage() {
  const [statusData, setStatusData] = useState<GuardrailsStatusResponse | null>(null);
  const [policiesData, setPoliciesData] =
    useState<GuardrailsPoliciesResponse | null>(null);
  const [auditEntries, setAuditEntries] = useState<GuardrailAuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [auditRefreshing, setAuditRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('layers');

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [statusRes, policiesRes, auditRes] = await Promise.all([
        getGuardrailsStatus(),
        getGuardrailsPolicies(),
        getGuardrailsAuditTrail(50),
      ]);
      setStatusData(statusRes);
      setPoliciesData(policiesRes);
      setAuditEntries(auditRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load guardrail telemetry',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const refreshAuditOnly = useCallback(async () => {
    setAuditRefreshing(true);
    try {
      const [auditRes, statusRes] = await Promise.allSettled([
        getGuardrailsAuditTrail(50),
        getGuardrailsStatus(),
      ]);
      if (auditRes.status === 'fulfilled') setAuditEntries(auditRes.value);
      if (statusRes.status === 'fulfilled') setStatusData(statusRes.value);
    } finally {
      setAuditRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadAll();
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title="Guardrails"
        description="9-layer safety enforcement, execution policies, live validation playground, and audit trail"
      >
        {statusData && (
          <Badge tone="status-verified" dot className="hidden sm:inline-flex">
            <span className="capitalize">{statusData.status}</span> · v{statusData.version}
          </Badge>
        )}

        <Link href="/settings">
          <Button variant="secondary" size="sm" className="gap-1.5">
            <Settings2 className="h-3.5 w-3.5" />
            Settings
          </Button>
        </Link>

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
          {error && <ApiConnectionError message={error} onRetry={loadAll} />}

          {loading && !statusData && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-card overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="px-5 py-4 space-y-2">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-7 w-20" />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Card key={i} className="p-4 space-y-3">
                    <Skeleton className="h-5 w-44" />
                    <Skeleton className="h-24 w-full" />
                  </Card>
                ))}
              </div>
            </div>
          )}

          {statusData && (
            <>
              {/* Hairline 3-stat strip */}
              <div className="rounded-xl border border-border bg-card overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
                <div className="px-5 py-4 space-y-1">
                  <span className="text-[13px] text-muted-foreground">Active defense layers</span>
                  <div className="font-mono text-[28px] font-medium text-foreground tabular-nums">
                    {Object.keys(statusData.categories).length} / 9
                  </div>
                </div>
                <div className="px-5 py-4 space-y-1">
                  <span className="text-[13px] text-muted-foreground">Token budget limit</span>
                  <div className="font-mono text-[28px] font-medium text-foreground tabular-nums">
                    {policiesData
                      ? policiesData.operational_budgets.max_tokens_per_run.toLocaleString()
                      : '—'}
                  </div>
                </div>
                <div className="px-5 py-4 space-y-1">
                  <span className="text-[13px] text-muted-foreground">Recorded audit events</span>
                  <div className="font-mono text-[28px] font-medium text-foreground tabular-nums">
                    {auditEntries.length}
                  </div>
                </div>
              </div>

              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList aria-label="Guardrail sections">
                  <TabsTrigger value="layers">9-layer status</TabsTrigger>
                  <TabsTrigger value="policies">Policies &amp; RBAC</TabsTrigger>
                  <TabsTrigger value="audit">
                    Audit trail
                    <span className="ml-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {auditEntries.length}
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="playground">Validation playground</TabsTrigger>
                </TabsList>

                <TabsContent value="layers">
                  <GuardrailLayersGrid status={statusData} />
                </TabsContent>

                <TabsContent value="policies">
                  {policiesData ? (
                    <GuardrailPoliciesPanel policies={policiesData} />
                  ) : (
                    <Card className="p-6 text-sm text-muted-foreground">
                      Policy details unavailable right now.
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="audit">
                  <GuardrailAuditTable
                    entries={auditEntries}
                    onRefresh={refreshAuditOnly}
                    refreshing={auditRefreshing}
                  />
                </TabsContent>

                <TabsContent value="playground">
                  <GuardrailPlayground onAuditUpdated={refreshAuditOnly} />
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
