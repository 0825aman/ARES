'use client';

import { Check, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { GuardrailsStatusResponse } from '@/lib/types/guardrails';

interface GuardrailLayersGridProps {
  status: GuardrailsStatusResponse;
}

const LAYER_TITLES: Record<string, string> = {
  '1_input_guardrails': '1. Input validation & injection firewall',
  '2_output_guardrails': '2. Output grounding & secret redaction',
  '3_tool_guardrails': '3. Tool execution RBAC & SSRF protection',
  '4_data_guardrails': '4. Data privacy & tenant isolation',
  '5_security_guardrails': '5. Jailbreak & SQL threat defense',
  '6_operational_guardrails': '6. Operational budgets & loop limits',
  '7_human_in_the_loop': '7. Human-in-the-loop checkpoints',
  '8_multi_agent_guardrails': '8. Multi-agent handoff governance',
  '9_ethical_and_compliance': '9. Ethical alignment & audit trail',
};

function formatCategoryTitle(key: string): string {
  if (key in LAYER_TITLES) return LAYER_TITLES[key];
  return key
    .replace(/^(\d+)_/, '$1. ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function GuardrailLayersGrid({ status }: GuardrailLayersGridProps) {
  const entries = Object.entries(status.categories);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-[15.5px] font-medium text-foreground">
            9-layer protection matrix
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Active safety, privacy, tool governance, and audit boundaries across the multi-agent pipeline.
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {entries.length} layers active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {entries.map(([key, layer]) => {
          const isEnabled = layer.status.toLowerCase() === 'enabled';
          return (
            <Card key={key} className="p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-medium leading-snug text-foreground">
                    {formatCategoryTitle(key)}
                  </h3>
                  <Badge
                    tone={isEnabled ? 'status-verified' : 'status-neutral'}
                    className="shrink-0 capitalize"
                  >
                    {isEnabled && <CheckCircle2 className="h-3 w-3" />}
                    <span>{layer.status}</span>
                  </Badge>
                </div>

                <ul className="space-y-1.5 border-t border-border/80 pt-3">
                  {layer.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2 text-xs text-muted-foreground leading-relaxed"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
