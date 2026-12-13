'use client';

import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  Globe,
  Hash,
  Info,
  Minus,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { EvidenceItem } from '@/lib/types/run';

interface EvidenceDetailDrawerProps {
  evidence: EvidenceItem | null;
  onClose: () => void;
  onOpenSource?: (sourceId: string) => void;
}

function relationshipBadgeProps(rel: string): {
  label: string;
  tone:
    | 'status-verified'
    | 'status-failed'
    | 'status-paused'
    | 'primary'
    | 'status-neutral';
  icon: React.ReactNode;
} {
  switch (rel) {
    case 'supports':
      return {
        label: 'Supports',
        tone: 'status-verified',
        icon: <Check className="h-3 w-3" />,
      };
    case 'contradicts':
      return {
        label: 'Contradicts',
        tone: 'status-failed',
        icon: <X className="h-3 w-3" />,
      };
    case 'qualifies':
      return {
        label: 'Qualifies',
        tone: 'status-paused',
        icon: <AlertCircle className="h-3 w-3" />,
      };
    case 'contextualizes':
      return {
        label: 'Contextualizes',
        tone: 'primary',
        icon: <Info className="h-3 w-3" />,
      };
    default:
      return {
        label: 'Neutral',
        tone: 'status-neutral',
        icon: <Minus className="h-3 w-3" />,
      };
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function EvidenceDetailDrawer({
  evidence,
  onClose,
  onOpenSource,
}: EvidenceDetailDrawerProps) {
  return (
    <Sheet
      open={evidence !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right">
        {evidence && (
          <div className="space-y-6">
            <SheetHeader className="pb-4 border-b border-border pr-8 space-y-3">
              {(() => {
                const rel = relationshipBadgeProps(evidence.evidence_relationship);
                return (
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge tone={rel.tone} className="gap-1">
                        {rel.icon}
                        <span>{rel.label}</span>
                      </Badge>
                      <Badge tone="neutral" className="capitalize">
                        {evidence.evidence_type.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    {evidence.source_id && onOpenSource && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const srcId = evidence.source_id!;
                          onClose();
                          onOpenSource(srcId);
                        }}
                      >
                        <span>Open in Sources</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                );
              })()}

              <div>
                <SheetTitle className="leading-snug">
                  {evidence.page_title || evidence.source_label}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Detailed excerpt and extraction provenance for this evidence record.
                </SheetDescription>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Relevance</span>
                  <span className="font-mono text-foreground">
                    {Math.round(evidence.relevance_score * 100)}%
                    {evidence.extraction_confidence !== null &&
                      ` · ${Math.round(evidence.extraction_confidence * 100)}% confidence`}
                  </span>
                </div>
                <Progress value={Math.round(evidence.relevance_score * 100)} />
              </div>
            </SheetHeader>

            {evidence.content && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Extracted passage
                </p>
                <div
                  dir="auto"
                  className="rounded-xl border border-border bg-surface-sunken px-3.5 py-3 text-[13px] leading-[21px] text-foreground max-h-56 overflow-y-auto"
                >
                  {evidence.content}
                </div>
              </div>
            )}

            {evidence.section_name && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Section
                </p>
                <p className="text-sm text-foreground">§ {evidence.section_name}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Source</p>
              <div className="rounded-xl border border-border bg-surface-sunken px-3.5 py-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0">
                      {evidence.source_type === 'document' ? (
                        <FileText className="h-3.5 w-3.5" />
                      ) : (
                        <Globe className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span className="font-mono text-foreground truncate">
                      {evidence.source_label}
                    </span>
                  </div>
                  <Badge tone="neutral">{evidence.source_type}</Badge>
                </div>

                {evidence.url && (
                  <a
                    href={evidence.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline break-all"
                  >
                    <BookOpen className="h-3 w-3 shrink-0" />
                    <span>{evidence.url}</span>
                  </a>
                )}

                {evidence.document_id && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Hash className="h-3 w-3 shrink-0" />
                    <span>
                      {evidence.chunk_index !== null && `Chunk ${evidence.chunk_index}`}
                      {evidence.page_number !== null &&
                        ` · Page ${evidence.page_number}`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Extraction
              </p>
              <dl className="rounded-xl border border-border bg-surface-sunken px-3.5 py-3 space-y-2 text-xs">
                {evidence.extraction_method && (
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">Method</dt>
                    <dd className="font-medium text-foreground capitalize">
                      {evidence.extraction_method}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Retrieved</dt>
                  <dd className="font-mono text-foreground">
                    {formatDate(evidence.retrieved_at)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Evidence ID</dt>
                  <dd className="font-mono text-muted-foreground truncate max-w-[190px]">
                    {evidence.id}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
