'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Info,
  XCircle,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils/cn';
import type { Claim, VerificationStatus } from '@/lib/types/run';

interface ClaimVerificationPanelProps {
  claims: Claim[];
}

function statusConfig(status: VerificationStatus): {
  label: string;
  tone:
    | 'status-verified'
    | 'status-paused'
    | 'status-failed'
    | 'status-neutral';
  icon: React.ReactNode;
} {
  switch (status) {
    case 'supported':
      return {
        label: 'Supported',
        tone: 'status-verified',
        icon: <CheckCircle2 className="h-3 w-3" />,
      };
    case 'partially_supported':
      return {
        label: 'Partial',
        tone: 'status-paused',
        icon: <Info className="h-3 w-3" />,
      };
    case 'contradicted':
      return {
        label: 'Contradicted',
        tone: 'status-failed',
        icon: <XCircle className="h-3 w-3" />,
      };
    case 'insufficient_evidence':
      return {
        label: 'Insufficient',
        tone: 'status-neutral',
        icon: <AlertTriangle className="h-3 w-3" />,
      };
    case 'unverified':
      return {
        label: 'Unverified',
        tone: 'status-neutral',
        icon: <AlertTriangle className="h-3 w-3" />,
      };
    default:
      return {
        label: status.replace(/_/g, ' '),
        tone: 'status-neutral',
        icon: <Info className="h-3 w-3" />,
      };
  }
}

function ConfidenceBar({
  confidence,
  status,
}: {
  confidence: number;
  status: VerificationStatus;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(confidence * 100)));
  const fillClass =
    status === 'contradicted'
      ? 'bg-status-failed'
      : status === 'partially_supported' || pct < 70
        ? 'bg-status-paused'
        : 'bg-status-verified';

  return (
    <div className="flex items-center gap-2.5">
      <div className="flex-1 h-1 rounded-full bg-surface-sunken overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-200', fillClass)}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-xs text-muted-foreground shrink-0 w-9 text-right tabular-nums">
        {pct}%
      </span>
    </div>
  );
}

function ClaimRow({ claim }: { claim: Claim }) {
  const [expanded, setExpanded] = useState(false);
  const v = claim.verification;
  const cfg = v
    ? statusConfig(v.verification_status)
    : statusConfig('unverified');

  return (
    <Card>
      <CardContent className="p-4">
        <button
          type="button"
          onClick={() => setExpanded((x) => !x)}
          aria-expanded={expanded}
          className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
        >
          <div className="flex items-start gap-3">
            <Badge tone={cfg.tone} className="shrink-0 mt-0.5 gap-1">
              {cfg.icon}
              <span>{cfg.label}</span>
            </Badge>

            <div className="flex-1 min-w-0 space-y-2">
              <p
                dir="auto"
                className="text-sm text-foreground leading-snug"
              >
                {claim.claim_text}
              </p>
              {v && (
                <ConfidenceBar
                  confidence={v.confidence}
                  status={v.verification_status}
                />
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
              {claim.is_high_impact && (
                <Badge
                  tone="status-paused"
                  className="gap-1 px-2"
                  title="High-impact claim"
                >
                  <Zap className="h-3 w-3" />
                  <span className="hidden sm:inline">High impact</span>
                </Badge>
              )}
              {expanded ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
          </div>
        </button>

        {expanded && v && (
          <div className="mt-3 pt-3 border-t border-border space-y-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="neutral" className="capitalize">
                {claim.claim_type.replace(/_/g, ' ')}
              </Badge>
              <span className="text-muted-foreground">
                § {claim.originating_section}
              </span>
            </div>

            {v.reasoning_summary && (
              <div className="space-y-1">
                <p className="font-medium text-foreground">Verification reasoning</p>
                <p
                  dir="auto"
                  className="text-[13px] leading-[20px] text-muted-foreground"
                >
                  {v.reasoning_summary}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 text-xs">
              {v.supporting_evidence_ids.length > 0 && (
                <span className="text-status-verified">
                  {v.supporting_evidence_ids.length} supporting evidence item
                  {v.supporting_evidence_ids.length === 1 ? '' : 's'}
                </span>
              )}
              {v.contradicting_evidence_ids.length > 0 && (
                <span className="text-status-failed">
                  {v.contradicting_evidence_ids.length} contradicting evidence item
                  {v.contradicting_evidence_ids.length === 1 ? '' : 's'}
                </span>
              )}
            </div>

            {v.evidence_limitations && (
              <p className="rounded-lg border border-status-paused/35 bg-status-paused-soft px-3 py-2 text-xs text-status-paused">
                {v.evidence_limitations}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ClaimVerificationPanel({ claims }: ClaimVerificationPanelProps) {
  if (claims.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface-sunken px-4 py-8 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">
          No claim verification records for this run.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Atomic claims are extracted and verified automatically during synthesis.
        </p>
      </div>
    );
  }

  const supported = claims.filter(
    (c) => c.verification?.verification_status === 'supported',
  ).length;
  const contradicted = claims.filter(
    (c) => c.verification?.verification_status === 'contradicted',
  ).length;
  const partial = claims.filter(
    (c) => c.verification?.verification_status === 'partially_supported',
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-mono text-xs text-muted-foreground">
          {claims.length} claim{claims.length === 1 ? '' : 's'}
        </span>
        {supported > 0 && (
          <Badge tone="status-verified">{supported} supported</Badge>
        )}
        {partial > 0 && <Badge tone="status-paused">{partial} partial</Badge>}
        {contradicted > 0 && (
          <Badge tone="status-failed">{contradicted} contradicted</Badge>
        )}
      </div>

      <div className="space-y-2.5">
        {claims.map((claim) => (
          <ClaimRow key={claim.id} claim={claim} />
        ))}
      </div>
    </div>
  );
}
