'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils/cn';
import type { CriticReview } from '@/lib/types/run';

interface CriticReviewPanelProps {
  review: CriticReview;
}

function assessmentConfig(assessment: CriticReview['overall_assessment']): {
  label: string;
  headline: string;
  tone: 'status-verified' | 'primary' | 'status-paused' | 'status-failed';
  icon: React.ReactNode;
} {
  switch (assessment) {
    case 'strong':
      return {
        label: 'Strong',
        headline: 'Overall assessment: Strong grounding',
        tone: 'status-verified',
        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      };
    case 'adequate':
      return {
        label: 'Adequate',
        headline: 'Overall assessment: Adequate grounding',
        tone: 'primary',
        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      };
    case 'weak':
      return {
        label: 'Weak',
        headline: 'Overall assessment: Weak grounding',
        tone: 'status-paused',
        icon: <AlertTriangle className="h-3.5 w-3.5" />,
      };
    case 'inadequate':
      return {
        label: 'Inadequate',
        headline: 'Overall assessment: Inadequate grounding',
        tone: 'status-failed',
        icon: <XCircle className="h-3.5 w-3.5" />,
      };
  }
}

function reviewStatusConfig(status: CriticReview['review_status']): {
  label: string;
  tone: 'status-verified' | 'status-paused' | 'status-failed' | 'status-neutral';
} {
  switch (status) {
    case 'approved':
      return { label: 'Approved', tone: 'status-verified' };
    case 'needs_attention':
      return { label: 'Needs attention', tone: 'status-paused' };
    case 'rejected':
      return { label: 'Rejected', tone: 'status-failed' };
    default:
      return { label: status.replace(/_/g, ' '), tone: 'status-neutral' };
  }
}

function IssueAccordion({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  const [open, setOpen] = useState(items.length > 0 && items.length <= 3);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[13px] font-medium text-foreground">
            {title}
          </span>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 font-mono text-[11px]',
              items.length > 0
                ? 'bg-status-paused-soft text-status-paused'
                : 'bg-surface-sunken text-subtle-foreground',
            )}
          >
            {items.length}
          </span>
        </div>
        {open ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
      </button>

      {open && (
        <div className="border-t border-border bg-surface-sunken/70 px-4 py-3">
          {items.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No issues recorded in this category.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {items.map((item, i) => (
                <li
                  key={i}
                  dir="auto"
                  className="flex items-start gap-2 text-[13px] leading-[19px] text-foreground"
                >
                  <span className="text-subtle-foreground shrink-0">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function CriticReviewPanel({ review }: CriticReviewPanelProps) {
  const assessment = assessmentConfig(review.overall_assessment);
  const statusCfg = reviewStatusConfig(review.review_status);

  const issueDimensions = [
    { title: 'Unsupported claims', items: review.unsupported_claims },
    { title: 'Citation issues', items: review.citation_issues },
    { title: 'Contradictory findings', items: review.contradictory_findings },
    { title: 'Missing evidence', items: review.missing_evidence },
    { title: 'Source quality issues', items: review.source_quality_issues },
    { title: 'Reasoning issues', items: review.reasoning_issues },
  ];

  return (
    <Card>
      <CardHeader className="pb-4 border-b border-border space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-[19px] leading-[26px] font-medium tracking-tight text-foreground">
              {assessment.headline}
            </h3>
            <span className="font-mono text-xs text-subtle-foreground shrink-0">
              v{review.review_version}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge tone={assessment.tone} className="gap-1">
              {assessment.icon}
              <span>{assessment.label}</span>
            </Badge>
            <Badge tone={statusCfg.tone}>{statusCfg.label}</Badge>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Recommended action:</span>
          <Badge tone="neutral" className="capitalize">
            {review.recommended_action.replace(/_/g, ' ')}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-5 space-y-5">
        {review.review_summary && (
          <p
            dir="auto"
            className="text-[14.5px] leading-[23px] text-foreground max-w-[68ch]"
          >
            {review.review_summary}
          </p>
        )}

        <div className="space-y-2">
          {issueDimensions.map((dim) => (
            <IssueAccordion key={dim.title} title={dim.title} items={dim.items} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
