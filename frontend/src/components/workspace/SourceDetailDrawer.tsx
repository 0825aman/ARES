'use client';

import {
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { Source } from '@/lib/types/run';

interface SourceDetailDrawerProps {
  source: Source | null;
  onClose: () => void;
}

function SourceTypeIcon({ type }: { type: string }) {
  if (type === 'academic') return <GraduationCap className="h-4 w-4" />;
  if (type === 'document') return <FileText className="h-4 w-4" />;
  return <Globe className="h-4 w-4" />;
}

function sourceTypeLabel(type: string): string {
  const map: Record<string, string> = {
    web: 'Web',
    academic: 'Academic',
    news: 'News',
    document: 'Document',
  };
  return map[type] ?? type;
}

function formatDate(iso: string): string {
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

export function SourceDetailDrawer({ source, onClose }: SourceDetailDrawerProps) {
  return (
    <Sheet
      open={source !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right">
        {source && (
          <div className="space-y-6">
            <SheetHeader className="pb-4 border-b border-border pr-8">
              <div className="flex items-start gap-3">
                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-sunken text-muted-foreground">
                  <SourceTypeIcon type={source.source_type} />
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <SheetTitle className="leading-snug">
                    {source.title ?? (
                      <span className="text-muted-foreground">Untitled source</span>
                    )}
                  </SheetTitle>
                  <SheetDescription className="sr-only">
                    Metadata and provenance details for the selected source.
                  </SheetDescription>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge tone="neutral">
                      {sourceTypeLabel(source.source_type)}
                    </Badge>
                    {source.is_peer_reviewed && (
                      <Badge tone="status-verified" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Peer-reviewed</span>
                      </Badge>
                    )}
                    {!source.is_accessible && (
                      <Badge tone="status-failed">Inaccessible</Badge>
                    )}
                  </div>
                </div>
              </div>
            </SheetHeader>

            {(source.url || source.doi) && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">Link</p>
                {source.doi && (
                  <a
                    href={`https://doi.org/${source.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline break-all"
                  >
                    <span>DOI: {source.doi}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                )}
                {!source.doi && source.url && (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline break-all"
                  >
                    <span>{source.url}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                )}
              </div>
            )}

            {(source.venue ||
              source.publisher ||
              source.publication_date ||
              source.authors) && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Publication
                </p>
                <div className="rounded-xl border border-border bg-surface-sunken px-3.5 py-3 space-y-2 text-[13px]">
                  {source.venue && (
                    <div className="flex items-start gap-2">
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <span className="text-foreground">{source.venue}</span>
                    </div>
                  )}
                  {source.publisher && !source.venue && (
                    <div className="flex items-start gap-2">
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <span className="text-foreground">{source.publisher}</span>
                    </div>
                  )}
                  {source.publication_date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="font-mono text-xs text-foreground">
                        {source.publication_date}
                      </span>
                    </div>
                  )}
                  {source.authors && (
                    <p className="text-xs text-muted-foreground pl-5 leading-relaxed">
                      {(() => {
                        try {
                          const parsed = JSON.parse(source.authors);
                          return Array.isArray(parsed)
                            ? parsed.join(', ')
                            : source.authors;
                        } catch {
                          return source.authors;
                        }
                      })()}
                    </p>
                  )}
                </div>
              </div>
            )}

            {source.credibility_notes && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Credibility notes
                </p>
                <p className="text-[13px] leading-[20px] text-foreground">
                  {source.credibility_notes}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Retrieval</p>
              <dl className="rounded-xl border border-border bg-surface-sunken px-3.5 py-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Provider</dt>
                  <dd className="font-medium text-foreground capitalize">
                    {source.retrieval_provider}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Retrieved</dt>
                  <dd className="font-mono text-foreground">
                    {formatDate(source.retrieved_at)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Source ID</dt>
                  <dd className="font-mono text-muted-foreground truncate max-w-[190px]">
                    {source.id}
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
