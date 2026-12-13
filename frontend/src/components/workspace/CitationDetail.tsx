'use client';

import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { Citation } from '@/lib/types/run';

interface CitationDetailProps {
  citation: Citation | null;
  onClose: () => void;
  onOpenSource?: (sourceId: string) => void;
}

export function CitationDetail({
  citation,
  onClose,
  onOpenSource,
}: CitationDetailProps) {
  return (
    <Sheet
      open={citation !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right">
        {citation && (
          <div className="space-y-6">
            <SheetHeader className="pb-4 border-b border-border pr-8">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 font-mono text-xs font-medium text-primary">
                    {citation.citation_key}
                  </span>
                  <Badge
                    tone={citation.is_verified ? 'status-verified' : 'status-neutral'}
                  >
                    {citation.is_verified ? (
                      <>
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Verified
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3 mr-1" />
                        Unverified
                      </>
                    )}
                  </Badge>
                </div>

                {citation.source_id && onOpenSource && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const srcId = citation.source_id!;
                      onClose();
                      onOpenSource(srcId);
                    }}
                  >
                    <span>Open in Sources</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>

              <SheetTitle className="pt-2">Citation traceability</SheetTitle>
              <SheetDescription>
                Provenance chain linking this report reference to underlying evidence.
              </SheetDescription>
            </SheetHeader>

            {citation.apa_formatted && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  APA citation
                </p>
                <p className="rounded-xl border border-border bg-surface-sunken px-3.5 py-3 text-[13px] leading-[20px] text-foreground">
                  {citation.apa_formatted}
                </p>
              </div>
            )}

            {citation.ieee_formatted && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  IEEE citation
                </p>
                <p className="rounded-xl border border-border bg-surface-sunken px-3.5 py-3 text-[13px] leading-[20px] text-foreground">
                  {citation.ieee_formatted}
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-xs font-medium text-muted-foreground">
                Traceability chain
              </p>
              <div className="rounded-xl border border-border bg-surface-sunken p-3.5 space-y-3 text-xs">
                <div className="flex items-center gap-2 text-foreground">
                  <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="font-medium">Report reference</span>
                  <ArrowRight className="h-3 w-3 text-subtle-foreground" />
                  <span className="font-mono text-primary">
                    {citation.citation_key}
                  </span>
                </div>

                {(citation.page_reference || citation.section_reference) && (
                  <div className="pl-5 space-y-1 text-muted-foreground">
                    {citation.page_reference && (
                      <p>
                        <span className="text-foreground font-medium">Page:</span>{' '}
                        {citation.page_reference}
                      </p>
                    )}
                    {citation.section_reference && (
                      <p>
                        <span className="text-foreground font-medium">Section:</span>{' '}
                        {citation.section_reference}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-1 border-t border-border pt-2.5">
                  <div className="flex items-center gap-2 text-foreground">
                    <BookOpen className="h-3.5 w-3.5 text-agent-supervisor shrink-0" />
                    <span className="font-medium">Evidence record</span>
                  </div>
                  <p className="pl-5 font-mono text-[11px] text-muted-foreground break-all">
                    {citation.evidence_id}
                  </p>
                </div>

                {citation.source_id && (
                  <div className="space-y-1 border-t border-border pt-2.5">
                    <div className="flex items-center gap-2 text-foreground">
                      <BookOpen className="h-3.5 w-3.5 text-status-verified shrink-0" />
                      <span className="font-medium">Source record</span>
                    </div>
                    <p className="pl-5 font-mono text-[11px] text-muted-foreground break-all">
                      {citation.source_id}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {(citation.doi || citation.url) && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  External link
                </p>
                {citation.doi ? (
                  <a
                    href={`https://doi.org/${citation.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline break-all"
                  >
                    <span>DOI: {citation.doi}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : citation.url ? (
                  <a
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline break-all"
                  >
                    <span>{citation.url}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : null}
              </div>
            )}

            {citation.validation_notes && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Validation notes
                </p>
                <p className="rounded-xl border border-status-paused/35 bg-status-paused-soft px-3.5 py-2.5 text-xs leading-[18px] text-status-paused">
                  {citation.validation_notes}
                </p>
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
