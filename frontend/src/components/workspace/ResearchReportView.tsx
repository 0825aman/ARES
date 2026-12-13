'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  Globe,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CitationDetail } from './CitationDetail';
import type {
  Citation,
  EvidenceReference,
  ResearchReport,
} from '@/lib/types/run';

interface ResearchReportViewProps {
  report: ResearchReport;
  citations?: Citation[];
  headerActions?: React.ReactNode;
  onOpenSource?: (sourceId: string) => void;
}

interface SourcePillEntry {
  id: string;
  label: string;
  title: string;
  sublabel: string;
  initial: string;
  url?: string;
  citation?: Citation;
}

function getHostname(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function parseSourceNumeral(tag: string): string {
  const m = tag.match(/\d+/);
  return m ? m[0] : tag;
}

function CitationChip({
  tagKey,
  citationMap,
  evidenceByLabel,
  onSelectCitation,
}: {
  tagKey: string;
  citationMap: Map<string, Citation>;
  evidenceByLabel: Map<string, EvidenceReference>;
  onSelectCitation: (citation: Citation) => void;
}) {
  const upper = tagKey.toUpperCase();
  const citation = citationMap.get(upper);
  const ev = evidenceByLabel.get(upper);
  const numeral = parseSourceNumeral(upper);

  const previewTitle =
    ev?.title ||
    ev?.filename ||
    getHostname(citation?.url ?? ev?.url) ||
    upper;
  const previewDomain =
    getHostname(citation?.url ?? ev?.url) ||
    (ev?.filename ? 'Uploaded document' : 'Primary source');
  const previewSnippet =
    ev?.excerpt ||
    citation?.apa_formatted ||
    'Referenced source passage';

  const resolvedCitation: Citation | null =
    citation ??
    (ev
      ? {
          id: `ref-${numeral}`,
          run_id: '',
          report_id: '',
          claim_id: null,
          evidence_id: upper,
          source_id: null,
          citation_key: upper,
          page_reference:
            ev.page_number != null ? String(ev.page_number) : null,
          section_reference:
            ev.chunk_index != null
              ? `Section ${ev.chunk_index + 1}`
              : null,
          url: ev.url ?? null,
          doi: null,
          apa_formatted: ev.excerpt ?? ev.title ?? null,
          ieee_formatted: null,
          is_verified: false,
          validation_notes: null,
          created_at: '1970-01-01T00:00:00Z',
        }
      : null);

  return (
    <span className="group/cite relative inline-block align-baseline mx-0.5">
      <button
        type="button"
        aria-label={`Source ${numeral}: ${previewTitle}`}
        onClick={() => {
          if (resolvedCitation) {
            onSelectCitation(resolvedCitation);
          }
        }}
        className="inline-flex h-[18px] min-w-[20px] items-center justify-center rounded-full border border-primary/25 bg-primary-soft px-1.5 align-middle font-mono text-[11px] font-medium leading-none text-primary transition-colors duration-150 hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {numeral}
      </button>

      {/* Accessible hover / focus preview card */}
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-modal mb-2 w-72 -translate-x-1/2 rounded-xl border border-border bg-popover p-3 text-left opacity-0 shadow-elevated transition-opacity duration-150 group-hover/cite:visible group-hover/cite:opacity-100 group-focus-within/cite:visible group-focus-within/cite:opacity-100 font-sans"
      >
        <span className="block text-[11px] font-medium text-primary truncate">
          {previewDomain}
        </span>
        <span className="mt-0.5 block text-xs font-medium text-foreground line-clamp-1">
          {previewTitle}
        </span>
        <span className="mt-1 block text-xs leading-[17px] text-muted-foreground line-clamp-2">
          {previewSnippet}
        </span>
      </span>
    </span>
  );
}

function TextWithCitations({
  text,
  citations,
  evidenceByLabel,
  onSelectCitation,
}: {
  text: string;
  citations: Citation[];
  evidenceByLabel: Map<string, EvidenceReference>;
  onSelectCitation: (citation: Citation) => void;
}) {
  const citationMap = useMemo(() => {
    const m = new Map<string, Citation>();
    for (const c of citations) {
      m.set(c.citation_key.toUpperCase(), c);
    }
    return m;
  }, [citations]);

  // Match single [SOURCE N] or grouped [SOURCE 1, SOURCE 2, SOURCE 8] / [SOURCE 1, 2]
  const parts = text.split(/(\[SOURCE\s+\d+(?:\s*,\s*(?:SOURCE\s*)?\d+)*\])/gi);

  return (
    <>
      {parts.map((part, i) => {
        if (/^\[SOURCE\s+\d+(?:\s*,\s*(?:SOURCE\s*)?\d+)*\]$/i.test(part)) {
          const numerals = part.match(/\d+/g) ?? [];
          return (
            <span key={i} className="inline">
              {numerals.map((num, idx) => (
                <CitationChip
                  key={`${i}-${idx}-${num}`}
                  tagKey={`[SOURCE ${num}]`}
                  citationMap={citationMap}
                  evidenceByLabel={evidenceByLabel}
                  onSelectCitation={onSelectCitation}
                />
              ))}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

export function ResearchReportView({
  report,
  citations = [],
  headerActions,
  onOpenSource,
}: ResearchReportViewProps) {
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);

  const webSources = report.sources.filter((s) => s.type === 'web');
  const docSources = report.sources.filter((s) => s.type === 'document');

  const evidenceByLabel = useMemo(() => {
    const map = new Map<string, EvidenceReference>();
    for (const ev of report.evidence_used) {
      map.set(ev.source_label.toUpperCase(), ev);
    }
    return map;
  }, [report.evidence_used]);

  const railSources = useMemo<SourcePillEntry[]>(() => {
    const seen = new Set<string>();
    const entries: SourcePillEntry[] = [];
    const citeByKey = new Map(
      citations.map((c) => [c.citation_key.toUpperCase(), c]),
    );

    for (const ev of report.evidence_used) {
      const key = ev.url || ev.filename || ev.source_label;
      if (seen.has(key)) continue;
      seen.add(key);

      const host = getHostname(ev.url);
      const title = ev.title || ev.filename || host || ev.source_label;
      const sublabel = host || ev.filename || 'Document';
      const initial = (sublabel.charAt(0) || 'S').toUpperCase();
      entries.push({
        id: `${ev.source_label}-${entries.length}`,
        label: ev.source_label,
        title,
        sublabel,
        initial,
        url: ev.url,
        citation: citeByKey.get(ev.source_label.toUpperCase()),
      });
    }

    if (entries.length === 0) {
      for (const src of report.sources) {
        const key = src.url || src.filename || src.title || String(entries.length);
        if (seen.has(key)) continue;
        seen.add(key);
        const host = getHostname(src.url);
        const sublabel = host || src.filename || src.type;
        const initial = (sublabel.charAt(0) || 'S').toUpperCase();
        entries.push({
          id: `src-${entries.length}`,
          label: `${entries.length + 1}`,
          title: src.title || sublabel,
          sublabel,
          initial,
          url: src.url,
        });
      }
    }

    return entries;
  }, [report.evidence_used, report.sources, citations]);

  return (
    <>
      <article className="max-w-[720px] space-y-6">
        {/* Report Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <time
                dateTime={report.generated_at}
                suppressHydrationWarning
                className="text-xs text-muted-foreground"
              >
                Generated {new Date(report.generated_at).toLocaleString()}
              </time>
              {webSources.length > 0 && (
                <Badge tone="neutral" className="gap-1">
                  <Globe className="h-3 w-3" />
                  <span>{webSources.length} web</span>
                </Badge>
              )}
              {docSources.length > 0 && (
                <Badge tone="neutral" className="gap-1">
                  <FileText className="h-3 w-3" />
                  <span>{docSources.length} doc</span>
                </Badge>
              )}
            </div>
          </div>

          {headerActions && (
            <div className="flex items-center gap-2 shrink-0">{headerActions}</div>
          )}
        </div>

        {/* Sticky Sources Rail */}
        {railSources.length > 0 && (
          <div className="sticky top-0 z-10 -mx-1 px-1 py-2.5 bg-background/95 backdrop-blur-md border-y border-border">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="text-xs font-medium text-muted-foreground shrink-0 pr-1">
                Sources
              </span>
              {railSources.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => {
                    if (src.citation) {
                      setSelectedCitation(src.citation);
                    } else if (src.url) {
                      window.open(src.url, '_blank', 'noopener,noreferrer');
                    }
                  }}
                  title={src.title}
                  className="inline-flex max-w-[200px] shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs text-foreground transition-colors hover:border-border-strong hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-border bg-surface-sunken text-[10px] font-medium text-muted-foreground">
                    {src.initial}
                  </span>
                  <span className="truncate">{src.sublabel}</span>
                  <span className="font-mono text-[10px] text-primary shrink-0">
                    {parseSourceNumeral(src.label)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Executive Summary */}
        <section className="space-y-2.5">
          <h2 className="text-[19px] leading-[28px] font-medium tracking-tight text-foreground">
            Executive summary
          </h2>
          <p
            dir="auto"
            className="font-serif text-[17px] leading-[29px] text-foreground max-w-[68ch]"
          >
            <TextWithCitations
              text={report.executive_summary}
              citations={citations}
              evidenceByLabel={evidenceByLabel}
              onSelectCitation={setSelectedCitation}
            />
          </p>
        </section>

        {/* Key Findings */}
        {report.key_findings.length > 0 && (
          <section className="space-y-3 border-t border-border pt-6">
            <h2 className="text-[19px] leading-[28px] font-medium tracking-tight text-foreground">
              Key findings
            </h2>
            <ol className="space-y-4">
              {report.key_findings.map((finding, i) => (
                <li key={i} className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-primary shrink-0 w-5 text-right">
                    {i + 1}.
                  </span>
                  <p
                    dir="auto"
                    className="font-serif text-[17px] leading-[29px] text-foreground max-w-[68ch]"
                  >
                    <TextWithCitations
                      text={finding}
                      citations={citations}
                      evidenceByLabel={evidenceByLabel}
                      onSelectCitation={setSelectedCitation}
                    />
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Observations */}
        {report.observations && (
          <section className="space-y-2.5 border-t border-border pt-6">
            <h2 className="text-[19px] leading-[28px] font-medium tracking-tight text-foreground">
              Cross-corroborated observations
            </h2>
            <p
              dir="auto"
              className="font-serif text-[17px] leading-[29px] text-foreground max-w-[68ch]"
            >
              <TextWithCitations
                text={report.observations}
                citations={citations}
                evidenceByLabel={evidenceByLabel}
                onSelectCitation={setSelectedCitation}
              />
            </p>
          </section>
        )}

        {/* Contradictions (Amber hairline callout) */}
        {report.contradictions && (
          <section className="rounded-xl border border-status-paused/40 bg-status-paused-soft p-5 space-y-2">
            <div className="flex items-center gap-2 text-status-paused">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <h2 className="text-[15px] font-medium">
                Contradictions &amp; inconsistencies
              </h2>
            </div>
            <p
              dir="auto"
              className="font-serif text-[17px] leading-[29px] text-foreground max-w-[68ch]"
            >
              <TextWithCitations
                text={report.contradictions}
                citations={citations}
                evidenceByLabel={evidenceByLabel}
                onSelectCitation={setSelectedCitation}
              />
            </p>
          </section>
        )}

        {/* Limitations (Muted callout) */}
        {report.limitations && (
          <section className="rounded-xl border border-border bg-surface-sunken p-5 space-y-2">
            <h2 className="text-[15px] font-medium text-foreground">
              Methodological limitations
            </h2>
            <p
              dir="auto"
              className="font-serif text-[16px] leading-[27px] text-muted-foreground max-w-[68ch]"
            >
              {report.limitations}
            </p>
          </section>
        )}

        {/* Evidence Grounding & References */}
        {report.evidence_used.length > 0 && (
          <section className="space-y-3 border-t border-border pt-6">
            <h2 className="text-[19px] leading-[28px] font-medium tracking-tight text-foreground">
              References
            </h2>
            <div className="divide-y divide-border rounded-xl border border-border bg-card">
              {report.evidence_used.map((ev, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-3">
                  <span className="mt-0.5 inline-flex h-5 shrink-0 items-center rounded-full border border-primary/25 bg-primary-soft px-2 font-mono text-[11px] font-medium text-primary">
                    {parseSourceNumeral(ev.source_label)}
                  </span>

                  <div className="flex-1 min-w-0 space-y-1">
                    {ev.source_type === 'web' ? (
                      <>
                        {ev.url ? (
                          <a
                            href={ev.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground hover:text-primary hover:underline break-words"
                          >
                            <span>{ev.title || ev.url}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          </a>
                        ) : (
                          <p className="text-sm font-medium text-foreground">
                            {ev.title || ev.source_label}
                          </p>
                        )}
                        {ev.excerpt && (
                          <p className="text-xs leading-[18px] text-muted-foreground line-clamp-2">
                            {ev.excerpt}
                          </p>
                        )}
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-foreground">
                        <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="font-medium">{ev.filename}</span>
                        {ev.page_number != null && (
                          <span className="text-muted-foreground">
                            · page {ev.page_number}
                          </span>
                        )}
                        {ev.chunk_index != null && ev.page_number == null && (
                          <span className="text-muted-foreground">
                            · section {ev.chunk_index + 1}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </article>

      <CitationDetail
        citation={selectedCitation}
        onClose={() => setSelectedCitation(null)}
        onOpenSource={onOpenSource}
      />
    </>
  );
}
