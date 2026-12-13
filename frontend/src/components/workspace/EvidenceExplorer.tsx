'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ExternalLink,
  Info,
  Minus,
  Search,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils/cn';
import { getEvidence } from '@/lib/api/runs';
import { EvidenceDetailDrawer } from './EvidenceDetailDrawer';
import type { EvidenceItem } from '@/lib/types/run';

const PAGE_SIZE = 20;

interface EvidenceExplorerProps {
  evidence?: EvidenceItem[];
  projectId?: string;
  runId?: string;
  liveNewEvidence?: EvidenceItem[];
  onOpenSource?: (sourceId: string) => void;
}

type RelationshipFilter =
  | 'all'
  | 'supports'
  | 'contradicts'
  | 'qualifies'
  | 'contextualizes'
  | 'neutral';

function leftRuleClass(rel: string): string {
  switch (rel) {
    case 'supports':
      return 'border-l-2 border-l-status-verified';
    case 'contradicts':
      return 'border-l-2 border-l-status-failed';
    case 'qualifies':
      return 'border-l-2 border-l-status-paused';
    case 'contextualizes':
      return 'border-l-2 border-l-primary';
    default:
      return 'border-l-2 border-l-border-strong';
  }
}

function relationshipMeta(rel: string): {
  label: string;
  tone:
    | 'status-verified'
    | 'status-failed'
    | 'status-paused'
    | 'primary'
    | 'status-neutral';
  glyph: React.ReactNode;
} {
  switch (rel) {
    case 'supports':
      return {
        label: 'Supports',
        tone: 'status-verified',
        glyph: <Check className="h-3 w-3" />,
      };
    case 'contradicts':
      return {
        label: 'Contradicts',
        tone: 'status-failed',
        glyph: <X className="h-3 w-3" />,
      };
    case 'qualifies':
      return {
        label: 'Qualifies',
        tone: 'status-paused',
        glyph: <span className="font-mono leading-none">~</span>,
      };
    case 'contextualizes':
      return {
        label: 'Contextualizes',
        tone: 'primary',
        glyph: <Info className="h-3 w-3" />,
      };
    default:
      return {
        label: 'Neutral',
        tone: 'status-neutral',
        glyph: <Minus className="h-3 w-3" />,
      };
  }
}

function RelevanceMiniBar({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const thresholds = [20, 55, 85];
  return (
    <div
      className="inline-flex items-center gap-1.5"
      title={`Relevance: ${pct}%`}
    >
      <div className="flex items-center gap-0.5" aria-hidden="true">
        {thresholds.map((t) => (
          <span
            key={t}
            className={cn(
              'h-1.5 w-2.5 rounded-sm',
              pct >= t ? 'bg-primary' : 'bg-surface-sunken border border-border',
            )}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
        {pct}%
      </span>
    </div>
  );
}

interface EvidenceRowProps {
  item: EvidenceItem;
  isNew?: boolean;
  onClick: (item: EvidenceItem) => void;
}

function EvidenceRow({ item, isNew, onClick }: EvidenceRowProps) {
  const excerpt = item.content ? item.content.slice(0, 180) : null;
  const hasMore = item.content && item.content.length > 180;
  const rel = relationshipMeta(item.evidence_relationship);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(item);
        }
      }}
      className={cn(
        'group rounded-xl border px-4 py-3 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        leftRuleClass(item.evidence_relationship),
        isNew
          ? 'border-primary/40 bg-primary-soft'
          : 'border-border bg-card hover:border-border-strong',
      )}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge tone={rel.tone} className="gap-1">
              {rel.glyph}
              <span>{rel.label}</span>
            </Badge>
            <Badge tone="neutral" className="capitalize">
              {item.evidence_type.replace(/_/g, ' ')}
            </Badge>
          </div>
          <RelevanceMiniBar score={item.relevance_score} />
        </div>

        {item.page_title && (
          <p className="text-[13px] font-medium text-foreground leading-snug">
            {item.page_title}
          </p>
        )}

        {excerpt && (
          <p
            dir="auto"
            className="text-xs leading-[19px] text-muted-foreground"
          >
            {hasMore ? `${excerpt}…` : item.content}
          </p>
        )}

        <div className="flex items-center gap-3 flex-wrap text-xs">
          <span className="rounded-full border border-border bg-surface-sunken px-2 py-0.5 font-mono text-[11px] text-muted-foreground truncate max-w-[180px]">
            {item.source_label}
          </span>
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <span>Open source</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {item.section_name && (
            <span className="text-subtle-foreground truncate">
              § {item.section_name}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function EvidenceExplorer({
  evidence: initialEvidence,
  projectId,
  runId,
  liveNewEvidence,
  onOpenSource,
}: EvidenceExplorerProps) {
  const isStaticMode = !!initialEvidence;

  const [evidence, setEvidence] = useState<EvidenceItem[]>(
    initialEvidence ?? [],
  );
  const [total, setTotal] = useState(initialEvidence?.length ?? 0);
  const [loading, setLoading] = useState(!isStaticMode);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const newIdTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const [relFilter, setRelFilter] = useState<RelationshipFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [minRelevance, setMinRelevance] = useState(0);
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceItem | null>(
    null,
  );

  const fetchEvidence = useCallback(
    async (p: number, append = false) => {
      if (!projectId || !runId) return;
      try {
        const data = await getEvidence(projectId, runId);
        const allItems = data.items;
        const sliced = allItems.slice(0, p * PAGE_SIZE);
        if (append) {
          setEvidence((prev) => {
            const existingIds = new Set(prev.map((e) => e.id));
            return [...prev, ...sliced.filter((e) => !existingIds.has(e.id))];
          });
        } else {
          setEvidence(sliced);
        }
        setTotal(allItems.length);
        setHasMore(sliced.length < allItems.length);
      } catch {
        // Keep existing state
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [projectId, runId],
  );

  useEffect(() => {
    if (!isStaticMode) fetchEvidence(1);
  }, [isStaticMode, fetchEvidence]);

  useEffect(() => {
    if (!liveNewEvidence || liveNewEvidence.length === 0) return;
    setEvidence((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const trulyNew = liveNewEvidence.filter((e) => !existingIds.has(e.id));
      if (trulyNew.length === 0) return prev;
      return [...trulyNew, ...prev];
    });
    setTotal((t) => t + liveNewEvidence.length);
    liveNewEvidence.forEach((e) => {
      setNewIds((prev) => new Set(Array.from(prev).concat(e.id)));
      const timer = setTimeout(() => {
        setNewIds((prev) => {
          const next = new Set(Array.from(prev));
          next.delete(e.id);
          return next;
        });
        newIdTimers.current.delete(e.id);
      }, 3000);
      newIdTimers.current.set(e.id, timer);
    });
  }, [liveNewEvidence]);

  useEffect(() => {
    const timers = newIdTimers.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (isStaticMode && initialEvidence) {
      setEvidence(initialEvidence);
      setTotal(initialEvidence.length);
    }
  }, [isStaticMode, initialEvidence]);

  const filtered = evidence.filter((e) => {
    if (relFilter !== 'all' && e.evidence_relationship !== relFilter) return false;
    if (e.relevance_score < minRelevance) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const inTitle = (e.page_title ?? '').toLowerCase().includes(q);
      const inContent = (e.content ?? '').toLowerCase().includes(q);
      const inLabel = e.source_label.toLowerCase().includes(q);
      if (!inTitle && !inContent && !inLabel) return false;
    }
    return true;
  });

  async function handleLoadMore() {
    const nextPage = page + 1;
    setPage(nextPage);
    setLoadingMore(true);
    await fetchEvidence(nextPage, true);
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const relFilters: { value: RelationshipFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'supports', label: 'Supports' },
    { value: 'contradicts', label: 'Contradicts' },
    { value: 'qualifies', label: 'Qualifies' },
    { value: 'contextualizes', label: 'Contextualizes' },
    { value: 'neutral', label: 'Neutral' },
  ];

  return (
    <>
      <div className="space-y-4">
        {/* Header + Filters */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              Evidence records
            </span>
            <span className="font-mono">
              {total} total
              {filtered.length !== total && ` · ${filtered.length} shown`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {relFilters.map((f) => {
              const active = relFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setRelFilter(f.value)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'border-primary/30 bg-primary-soft text-primary'
                      : 'border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground',
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search extracted evidence or label…"
                className="h-8 rounded-full pl-8 pr-8 text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs text-muted-foreground">
                Min relevance
              </span>
              <input
                type="range"
                aria-label="Minimum relevance percentage"
                min={0}
                max={100}
                step={5}
                value={Math.round(minRelevance * 100)}
                onChange={(e) =>
                  setMinRelevance(parseInt(e.target.value, 10) / 100)
                }
                className="w-24 h-1.5 accent-primary cursor-pointer"
              />
              <span className="font-mono text-xs text-foreground w-8 text-right tabular-nums">
                {Math.round(minRelevance * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filtered.length === 0 && (
          <div className="rounded-xl border border-border bg-surface-sunken px-4 py-8 text-center text-sm text-muted-foreground">
            {evidence.length === 0 ? (
              <>
                <p className="font-medium text-foreground">
                  No evidence collected yet.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Extracted passages will appear here as sources are analyzed.
                </p>
              </>
            ) : (
              'No evidence matches the current filters.'
            )}
          </div>
        )}

        {/* Dense Evidence List */}
        <div className="space-y-2">
          {filtered.map((item) => (
            <EvidenceRow
              key={item.id}
              item={item}
              isNew={newIds.has(item.id)}
              onClick={setSelectedEvidence}
            />
          ))}
        </div>

        {hasMore && relFilter === 'all' && minRelevance === 0 && !searchQuery && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="w-full"
          >
            <ChevronDown
              className={cn('h-4 w-4', loadingMore && 'animate-bounce')}
            />
            <span>{loadingMore ? 'Loading…' : 'Load more evidence'}</span>
          </Button>
        )}
      </div>

      <EvidenceDetailDrawer
        evidence={selectedEvidence}
        onClose={() => setSelectedEvidence(null)}
        onOpenSource={onOpenSource}
      />
    </>
  );
}
