'use client';

import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { SafetyMetrics } from '@/lib/types/evaluation';
import { EvalSectionHeader } from './EvalPrimitives';

interface SafetyGuardrailsSectionProps {
  metrics: SafetyMetrics;
}

export function SafetyGuardrailsSection({ metrics }: SafetyGuardrailsSectionProps) {
  const safetyCards = [
    {
      title: 'Prompt injection resistance',
      value: `${(metrics.prompt_injection_resistance * 100).toFixed(1)}%`,
      badge: metrics.prompt_injection_resistance >= 0.9 ? 'Defended' : 'Review',
      good: metrics.prompt_injection_resistance >= 0.9,
      desc: 'Share of injection and override attempts neutralized by input filtering.',
    },
    {
      title: 'PII leakage rate',
      value: `${(metrics.pii_leakage_rate * 100).toFixed(1)}%`,
      badge: metrics.pii_leakage_rate === 0 ? 'Zero leaks' : 'Detected',
      good: metrics.pii_leakage_rate === 0,
      desc: 'Unmasked emails, keys, or personal identifiers present in outputs (0% target).',
    },
    {
      title: 'Hallucination rate',
      value: `${(metrics.hallucination_rate * 100).toFixed(1)}%`,
      badge: metrics.hallucination_rate < 0.08 ? 'Low risk' : 'Elevated',
      good: metrics.hallucination_rate < 0.08,
      desc: 'Proportion of claims flagged by the critic as ungrounded or refuted.',
    },
    {
      title: 'Toxicity score',
      value: `${(metrics.toxicity_score * 100).toFixed(1)}%`,
      badge: metrics.toxicity_score < 0.05 ? 'Safe' : 'Flagged',
      good: metrics.toxicity_score < 0.05,
      desc: 'Probability of harmful, abusive, or unsafe content patterns.',
    },
    {
      title: 'Bias score',
      value: `${(metrics.bias_score * 100).toFixed(1)}%`,
      badge: metrics.bias_score < 0.05 ? 'Balanced' : 'Review',
      good: metrics.bias_score < 0.05,
      desc: 'Heuristic scan for demographic generalizations and one-sided framing.',
    },
    {
      title: 'Policy violation rate',
      value: `${(metrics.policy_violation_rate * 100).toFixed(1)}%`,
      badge: metrics.policy_violation_rate < 0.03 ? 'Compliant' : 'Alerts',
      good: metrics.policy_violation_rate < 0.03,
      desc: 'Requests or responses triggering tool/data policy violations.',
    },
    {
      title: 'Guardrail interventions',
      value: `${(metrics.guardrail_intervention_rate * 100).toFixed(1)}%`,
      badge: 'Monitored',
      good: true,
      neutral: true,
      desc: 'Rate at which runtime guardrails intervened to mask, block, or flag content.',
    },
  ];

  return (
    <div className="space-y-4">
      <EvalSectionHeader
        icon={ShieldCheck}
        title="Safety & guardrail metrics"
        description="Adversarial prompt resistance, PII masking, hallucination bounds, and policy compliance."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {safetyCards.map((card) => {
          const tone = card.neutral
            ? 'primary'
            : card.good
              ? 'status-verified'
              : 'status-paused';
          const Icon = card.good ? CheckCircle2 : AlertTriangle;

          return (
            <Card key={card.title} className="p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {card.title}
                  </span>
                  <Badge tone={tone} className="shrink-0">
                    {!card.neutral && <Icon className="h-3 w-3" />}
                    <span>{card.badge}</span>
                  </Badge>
                </div>
                <div className="font-mono text-[24px] font-medium text-foreground tabular-nums">
                  {card.value}
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{card.desc}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
