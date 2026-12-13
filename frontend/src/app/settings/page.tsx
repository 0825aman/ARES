'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { ApiConnectionError } from '@/components/common/ApiConnectionError';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getSystemHealth } from '@/lib/api/health';
import {
  getGuardrailsPolicies,
  getGuardrailsStatus,
} from '@/lib/api/guardrails';
import { getAgentStyle } from '@/lib/constants/agentTokens';
import type { SystemHealthCheck } from '@/lib/types/health';
import type {
  GuardrailsPoliciesResponse,
  GuardrailsStatusResponse,
} from '@/lib/types/guardrails';
import { cn } from '@/lib/utils/cn';

const SWARM_ROLES: Array<{
  key: 'planner' | 'researcher' | 'supervisor' | 'critic';
  title: string;
  role: string;
  summary: string;
}> = [
  {
    key: 'planner',
    title: 'Planner',
    role: 'Task decomposition',
    summary:
      'Breaks the research question into bounded sub-tasks, initial search queries, and verification criteria.',
  },
  {
    key: 'researcher',
    title: 'Researcher',
    role: 'Evidence retrieval',
    summary:
      'Executes web and document queries, retrieves candidate passages, and links extracted snippets to sources.',
  },
  {
    key: 'supervisor',
    title: 'Supervisor',
    role: 'Orchestration & loop control',
    summary:
      'Coordinates research depth, tracks coverage against plan objectives, and escalates HITL checkpoints.',
  },
  {
    key: 'critic',
    title: 'Critic',
    role: 'Adversarial verification',
    summary:
      'Cross-checks claims against evidence, flags contradictions, and blocks unsupported assertions before synthesis.',
  },
];

function formatSlug(raw: string): string {
  return raw
    .replace(/^\d+_/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/^Rb\b/i, 'RBAC');
}

function getRiskTone(
  risk: string,
): 'status-failed' | 'status-paused' | 'status-neutral' {
  const r = risk.toLowerCase();
  if (r === 'critical' || r === 'high') return 'status-failed';
  if (r === 'medium') return 'status-paused';
  return 'status-neutral';
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('runtime');
  const [health, setHealth] = useState<SystemHealthCheck | null>(null);
  const [policies, setPolicies] = useState<GuardrailsPoliciesResponse | null>(null);
  const [guardrailStatus, setGuardrailStatus] =
    useState<GuardrailsStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);

  const loadDiagnostics = useCallback(async () => {
    try {
      const [hRes, pRes, sRes] = await Promise.allSettled([
        getSystemHealth(),
        getGuardrailsPolicies(),
        getGuardrailsStatus(),
      ]);

      if (hRes.status === 'fulfilled') setHealth(hRes.value);
      if (pRes.status === 'fulfilled') setPolicies(pRes.value);
      if (sRes.status === 'fulfilled') setGuardrailStatus(sRes.value);
    } finally {
      setLoading(false);
      setProbing(false);
    }
  }, []);

  useEffect(() => {
    loadDiagnostics();
  }, [loadDiagnostics]);

  const handleProbe = () => {
    setProbing(true);
    loadDiagnostics();
  };

  const layerCount = guardrailStatus
    ? Object.keys(guardrailStatus.categories).length
    : 0;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title="Settings"
        description="Measured backend health diagnostics, live guardrail policies, budgets, and agent roles"
      >
        <Button
          variant="secondary"
          size="sm"
          onClick={handleProbe}
          disabled={probing}
          className="gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${probing ? 'animate-spin' : ''}`} />
          {probing ? 'Testing...' : 'Test health & ping'}
        </Button>
      </PageHeader>

      <div className="page-content">
        <div className="mx-auto max-w-[1040px] space-y-6 pb-12">
          {/* Live Health Summary Strip */}
          {health && health.status === 'unreachable' ? (
            <ApiConnectionError
              message={health.error}
              onRetry={handleProbe}
            />
          ) : health ? (
            <Card className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                {health.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-status-verified" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-status-paused" />
                )}
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">
                    {health.ok
                      ? 'Backend service responding normally'
                      : 'Backend reported degraded database health'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Checked {new Date(health.checkedAt).toLocaleTimeString()} · Version{' '}
                    <span className="font-mono text-foreground">
                      {health.version ?? '—'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 self-start sm:self-auto">
                <Badge tone={health.ok ? 'status-verified' : 'status-paused'} dot>
                  {health.status}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {health.rttMs} ms RTT
                </span>
              </div>
            </Card>
          ) : null}

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList aria-label="Settings sections">
              <TabsTrigger value="runtime">Runtime &amp; health</TabsTrigger>
              <TabsTrigger value="guardrails">Security &amp; guardrails</TabsTrigger>
              <TabsTrigger value="policies">Policies &amp; budgets</TabsTrigger>
              <TabsTrigger value="swarm">Swarm roles</TabsTrigger>
            </TabsList>

            {/* Tab 1: Runtime & Health */}
            <TabsContent value="runtime" className="space-y-6">
              <Card className="p-5 sm:p-6 space-y-4">
                <div className="space-y-0.5">
                  <h2 className="text-[15.5px] font-medium text-foreground">
                    Backend telemetry
                  </h2>
                  <p className="text-[13px] text-muted-foreground">
                    Values reported directly by <code className="font-mono text-xs">/api/v1/health</code> with client-measured round-trip latency.
                  </p>
                </div>

                {loading && !health ? (
                  <div className="space-y-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : (
                  <dl className="divide-y divide-border text-sm">
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                      <dt className="text-muted-foreground">API status</dt>
                      <dd className="sm:col-span-2 font-medium text-foreground capitalize">
                        {health?.status ?? 'Unknown'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                      <dt className="text-muted-foreground">Release version</dt>
                      <dd className="sm:col-span-2 font-mono text-foreground">
                        {health?.version ?? '—'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                      <dt className="text-muted-foreground">Environment</dt>
                      <dd className="sm:col-span-2 font-mono text-foreground">
                        {health?.environment ?? '—'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                      <dt className="text-muted-foreground">Database connectivity</dt>
                      <dd className="sm:col-span-2 font-mono text-foreground">
                        {health?.database ?? '—'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                      <dt className="text-muted-foreground">Measured RTT</dt>
                      <dd className="sm:col-span-2 font-mono text-foreground tabular-nums">
                        {health ? `${health.rttMs} ms` : '—'}
                      </dd>
                    </div>
                  </dl>
                )}
              </Card>

              {/* Show failover chain ONLY if backend /guardrails/policies returns it */}
              {policies?.failover_chain && policies.failover_chain.length > 0 && (
                <Card className="p-5 sm:p-6 space-y-4">
                  <div className="space-y-0.5">
                    <h2 className="text-[15.5px] font-medium text-foreground">
                      Provider failover chain
                    </h2>
                    <p className="text-[13px] text-muted-foreground">
                      Ordered inference chain reported by backend configuration.
                    </p>
                  </div>
                  <ol className="divide-y divide-border text-sm">
                    {policies.failover_chain.map((provider, index) => (
                      <li
                        key={provider}
                        className="flex items-center justify-between py-2.5"
                      >
                        <span className="font-mono text-foreground">{provider}</span>
                        <Badge tone="neutral">Tier {index + 1}</Badge>
                      </li>
                    ))}
                  </ol>
                </Card>
              )}
            </TabsContent>

            {/* Tab 2: Security & Guardrails */}
            <TabsContent value="guardrails" className="space-y-6">
              <Card className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-0.5">
                    <h2 className="flex items-center gap-2 text-[15.5px] font-medium text-foreground">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      Active defense posture
                    </h2>
                    <p className="text-[13px] text-muted-foreground">
                      Live enforcement overview from <code className="font-mono text-xs">/api/v1/guardrails/status</code>.
                    </p>
                  </div>
                  <Link href="/guardrails">
                    <Button variant="secondary" size="sm" className="gap-1.5">
                      Open Guardrails Console
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>

                {guardrailStatus ? (
                  <dl className="divide-y divide-border text-sm">
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                      <dt className="text-muted-foreground">Guardrail engine</dt>
                      <dd className="sm:col-span-2 text-foreground">
                        {guardrailStatus.system_name}{' '}
                        <span className="font-mono text-xs text-muted-foreground">
                          v{guardrailStatus.version}
                        </span>
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                      <dt className="text-muted-foreground">Status</dt>
                      <dd className="sm:col-span-2">
                        <Badge tone="status-verified" dot className="capitalize">
                          {guardrailStatus.status}
                        </Badge>
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                      <dt className="text-muted-foreground">Configured layers</dt>
                      <dd className="sm:col-span-2 font-mono text-foreground tabular-nums">
                        {layerCount} active layers
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                      <dt className="text-muted-foreground">Recent audit events</dt>
                      <dd className="sm:col-span-2 font-mono text-foreground tabular-nums">
                        {guardrailStatus.recent_audit_events_count}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Unable to load live guardrail status right now.
                  </p>
                )}
              </Card>

              {policies && (
                <Card className="p-5 sm:p-6 space-y-4">
                  <div className="space-y-0.5">
                    <h2 className="text-[15.5px] font-medium text-foreground">
                      Human-in-the-loop gatekeepers
                    </h2>
                    <p className="text-[13px] text-muted-foreground">
                      Actions requiring human approval before execution proceeds.
                    </p>
                  </div>

                  <dl className="divide-y divide-border text-sm">
                    {Object.entries(policies.actions_requiring_human_approval).map(
                      ([action, risk]) => (
                        <div
                          key={action}
                          className="flex items-center justify-between gap-4 py-2.5"
                        >
                          <dt className="text-foreground">{formatSlug(action)}</dt>
                          <dd>
                            <Badge tone={getRiskTone(risk)} className="capitalize">
                              {risk} risk
                            </Badge>
                          </dd>
                        </div>
                      ),
                    )}
                  </dl>

                  {policies.restricted_system_tools.length > 0 && (
                    <div className="border-t border-border pt-4 space-y-2">
                      <span className="block text-xs font-medium text-muted-foreground">
                        Restricted system tools
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {policies.restricted_system_tools.map((tool) => (
                          <Badge key={tool} tone="status-failed">
                            <span className="font-mono">{tool}</span>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              )}
            </TabsContent>

            {/* Tab 3: Policies & Budgets */}
            <TabsContent value="policies" className="space-y-6">
              {policies ? (
                <>
                  <Card className="p-5 sm:p-6 space-y-4">
                    <div className="space-y-0.5">
                      <h2 className="text-[15.5px] font-medium text-foreground">
                        Operational budgets
                      </h2>
                      <p className="text-[13px] text-muted-foreground">
                        Runtime execution and resource bounds enforced per research run.
                      </p>
                    </div>

                    <dl className="divide-y divide-border text-sm">
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                        <dt className="text-muted-foreground">Max execution time</dt>
                        <dd className="sm:col-span-2 font-mono text-foreground tabular-nums">
                          {policies.operational_budgets.max_execution_time_seconds}s
                        </dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                        <dt className="text-muted-foreground">Max tokens per run</dt>
                        <dd className="sm:col-span-2 font-mono text-foreground tabular-nums">
                          {policies.operational_budgets.max_tokens_per_run.toLocaleString()}
                        </dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                        <dt className="text-muted-foreground">Cost budget cap</dt>
                        <dd className="sm:col-span-2 font-mono text-foreground tabular-nums">
                          ${policies.operational_budgets.max_cost_budget_usd.toFixed(2)} USD
                        </dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                        <dt className="text-muted-foreground">Max supervisor iterations</dt>
                        <dd className="sm:col-span-2 font-mono text-foreground tabular-nums">
                          {policies.operational_budgets.max_supervisor_iterations}
                        </dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                        <dt className="text-muted-foreground">Max critic cycles</dt>
                        <dd className="sm:col-span-2 font-mono text-foreground tabular-nums">
                          {policies.operational_budgets.max_critic_cycles}
                        </dd>
                      </div>
                    </dl>
                  </Card>

                  <Card className="p-5 sm:p-6 space-y-4">
                    <div className="space-y-0.5">
                      <h2 className="text-[15.5px] font-medium text-foreground">
                        User RBAC matrix
                      </h2>
                      <p className="text-[13px] text-muted-foreground">
                        Role-based access privileges loaded from <code className="font-mono text-xs">/api/v1/guardrails/policies</code>.
                      </p>
                    </div>

                    <dl className="divide-y divide-border text-sm">
                      {Object.entries(policies.user_roles_rbac).map(
                        ([role, permissions]) => (
                          <div
                            key={role}
                            className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-3 sm:gap-4"
                          >
                            <dt className="font-medium text-foreground capitalize">
                              {role}
                            </dt>
                            <dd className="sm:col-span-2 flex flex-wrap gap-1.5">
                              {permissions.map((perm) => (
                                <Badge key={perm} tone="neutral">
                                  <span className="font-mono">{perm}</span>
                                </Badge>
                              ))}
                            </dd>
                          </div>
                        ),
                      )}
                    </dl>
                  </Card>
                </>
              ) : (
                <Card className="p-6 text-sm text-muted-foreground">
                  Guardrail policy matrices are unavailable while the backend is unreachable.
                </Card>
              )}
            </TabsContent>

            {/* Tab 4: Swarm Roles */}
            <TabsContent value="swarm" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SWARM_ROLES.map((agent) => {
                  const style = getAgentStyle(agent.key, agent.title);
                  const allowedTools = policies?.role_tool_permissions?.[agent.key] ?? [];
                  return (
                    <Card key={agent.key} className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn('h-2.5 w-2.5 rounded-full', style.dotClass)}
                            aria-hidden="true"
                          />
                          <h3 className="text-[15px] font-medium text-foreground">
                            {agent.title}
                          </h3>
                        </div>
                        <Badge tone={style.badgeTone}>{agent.role}</Badge>
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {agent.summary}
                      </p>

                      {allowedTools.length > 0 && (
                        <div className="border-t border-border pt-3 space-y-1.5">
                          <span className="block text-[11px] font-medium text-subtle-foreground">
                            Authorized tools
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {allowedTools.map((tool) => (
                              <Badge key={tool} tone="neutral">
                                <span className="font-mono">{tool}</span>
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
