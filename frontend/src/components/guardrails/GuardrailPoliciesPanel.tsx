'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getAgentStyle } from '@/lib/constants/agentTokens';
import type { GuardrailsPoliciesResponse } from '@/lib/types/guardrails';
import { cn } from '@/lib/utils/cn';

interface GuardrailPoliciesPanelProps {
  policies: GuardrailsPoliciesResponse;
}

function formatActionName(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getRiskTone(
  risk: string,
): 'status-failed' | 'status-paused' | 'status-neutral' {
  const r = risk.toLowerCase();
  if (r === 'critical' || r === 'high') return 'status-failed';
  if (r === 'medium') return 'status-paused';
  return 'status-neutral';
}

export function GuardrailPoliciesPanel({ policies }: GuardrailPoliciesPanelProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Operational Budgets */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-[15.5px] font-medium text-foreground">
              Operational budgets &amp; loop limits
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Hard execution thresholds enforced per run by <code className="font-mono text-xs">operational_guardrails</code>.
            </p>
          </div>

          <dl className="divide-y divide-border text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Max execution time</dt>
              <dd className="font-mono font-medium text-foreground tabular-nums">
                {policies.operational_budgets.max_execution_time_seconds}s
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Max tokens per run</dt>
              <dd className="font-mono font-medium text-foreground tabular-nums">
                {policies.operational_budgets.max_tokens_per_run.toLocaleString()}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Max cost budget</dt>
              <dd className="font-mono font-medium text-foreground tabular-nums">
                ${policies.operational_budgets.max_cost_budget_usd.toFixed(2)} USD
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Max supervisor iterations</dt>
              <dd className="font-mono font-medium text-foreground tabular-nums">
                {policies.operational_budgets.max_supervisor_iterations}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">Max critic revision cycles</dt>
              <dd className="font-mono font-medium text-foreground tabular-nums">
                {policies.operational_budgets.max_critic_cycles}
              </dd>
            </div>
          </dl>
        </Card>

        {/* Actions Requiring Human Approval */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-[15.5px] font-medium text-foreground">
              Human approval matrix
            </h2>
            <p className="text-[13px] text-muted-foreground">
              High-consequence actions gated on administrator sign-off before proceeding.
            </p>
          </div>

          <dl className="divide-y divide-border text-sm">
            {Object.entries(policies.actions_requiring_human_approval).map(
              ([action, risk]) => (
                <div
                  key={action}
                  className="flex items-center justify-between gap-4 py-2.5"
                >
                  <dt className="text-foreground">{formatActionName(action)}</dt>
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
                Restricted system tools (globally blocked)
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agent Tool Permissions */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-[15.5px] font-medium text-foreground">
              Agent role-tool permissions
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Scoped tool allowlists assigned to each autonomous swarm role.
            </p>
          </div>

          <dl className="divide-y divide-border text-sm">
            {Object.entries(policies.role_tool_permissions).map(
              ([role, tools]) => {
                const style = getAgentStyle(role);
                return (
                  <div
                    key={role}
                    className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-3 sm:gap-4"
                  >
                    <dt className="flex items-center gap-2 font-medium text-foreground capitalize">
                      <span
                        className={cn('h-2 w-2 rounded-full shrink-0', style.dotClass)}
                        aria-hidden="true"
                      />
                      <span>{style.label}</span>
                    </dt>
                    <dd className="sm:col-span-2 flex flex-wrap gap-1.5">
                      {tools.map((tool) => (
                        <Badge key={tool} tone="neutral">
                          <span className="font-mono">{tool}</span>
                        </Badge>
                      ))}
                    </dd>
                  </div>
                );
              },
            )}
          </dl>
        </Card>

        {/* User RBAC Matrix */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-[15.5px] font-medium text-foreground">
              User role RBAC policies
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Data and operational capability scopes assigned per user account tier.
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
      </div>
    </div>
  );
}
