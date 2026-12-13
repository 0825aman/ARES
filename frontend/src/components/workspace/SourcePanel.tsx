'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils/cn';
import { getSourceById, getSources } from '@/lib/api/runs';
import { SourceDetailDrawer } from './SourceDetailDrawer';
import type { Source } from '@/lib/types/run';

const PAGE_SIZE = 20;

interface SourcePanelProps {
  sources?: Source[];
  projectId?: string;
  runId?: string;
  liveNewSources?: Source[];
  openSourceId?: string | null;
  onSourceOpened?: () => void;
}

type SourceTypeFilter = 'all' | 'web' | 'academic' | 'document' | 'news';

function sourceTypeLabel(type: string): string {
  const map: Record<string, string> = {
    web: 'Web',
    academic: 'Academic',
    news: 'News',
    document: 'Document',
  };
  return map[type] ?? type;
}

function getSourceDomain(source: Source): string {
  if (source.url) {
    try {
      return new URL(source.url).hostname.replace(/^www\./, '');
    } catch {
      // fall through
    }
  }
  return source.venue || source.publisher || sourceTypeLabel(source.source_type);
}

function getAvatarLetter(source: Source): string {
  const hostOrTitle = getSourceDomain(source) || source.title || 'S';
  return hostOrTitle.trim().charAt(0).toUpperCase() || 'S';
}

function formatRelativeTime(iso: string): string {
  try {
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(iso).toLocaleDateString();
  } catch {
    return '';
  }
}

interface SourceRowProps {
  source: Source;
  isNew?: boolean;
  onClick: (source: Source) => void;
}

function SourceRow({ source, isNew, onClick }: SourceRowProps) {
  const domain = getSourceDomain(source);
  const initial = getAvatarLetter(source);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(source)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(source);
        }
      }}
      className={cn(
        'group flex items-start gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isNew
          ? 'border-primary/40 bg-primary-soft'
          : 'border-border bg-card hover:border-border-strong',
      )}
    >
      {/* Letter Avatar */}
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface-sunken text-xs font-medium text-foreground">
        {initial}
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-foreground leading-snug">
            {source.title ?? (
              <span className="text-muted-foreground">Untitled source</span>
            )}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge tone="neutral">{sourceTypeLabel(source.source_type)}</Badge>
            {source.is_peer_reviewed && (
              <Badge tone="status-verified" className="gap-1">
                <CheckCircle2 className="h-3 w-3" />
                <span>Peer-reviewed</span>
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
          <span className="truncate max-w-[260px]">{domain}</span>
          {source.publication_date && (
            <span className="font-mono text-[11px] text-subtle-foreground">
              · {source.publication_date.slice(0, 4)}
            </span>
          )}
          {source.doi && (
            <a
              href={`https://doi.org/${source.doi}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <span>DOI: {source.doi}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {!source.doi && source.url && (
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <span>Open link</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <span className="ml-auto font-mono text-[11px] text-subtle-foreground">
            {formatRelativeTime(source.retrieved_at)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function SourcePanel({
  sources: initialSources,
  projectId,
  runId,
  liveNewSources,
  openSourceId,
  onSourceOpened,
}: SourcePanelProps) {
  const isStaticMode = !!initialSources;

  const [sources, setSources] = useState<Source[]>(initialSources ?? []);
  const [total, setTotal] = useState(initialSources?.length ?? 0);
  const [loading, setLoading] = useState(!isStaticMode);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [newSourceIds, setNewSourceIds] = useState<Set<string>>(new Set());
  const newSourceTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const [typeFilter, setTypeFilter] = useState<SourceTypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSource, setSelectedSource] = useState<Source | null>(null);

  useEffect(() => {
    if (!openSourceId) return;
    const local = sources.find((s) => s.id === openSourceId);
    if (local) {
      setSelectedSource(local);
      onSourceOpened?.();
      return;
    }
    if (projectId && runId) {
      getSourceById(projectId, runId, openSourceId)
        .then((src) => {
          setSelectedSource(src);
          onSourceOpened?.();
        })
        .catch(() => onSourceOpened?.());
    } else {
      onSourceOpened?.();
    }
  }, [openSourceId]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchSources = useCallback(
    async (p: number, append = false) => {
      if (!projectId || !runId) return;
      try {
        const data = await getSources(projectId, runId);
        const allItems = data.items;
        const sliced = allItems.slice(0, p * PAGE_SIZE);

        if (append) {
          setSources((prev) => {
            const existingIds = new Set(prev.map((s) => s.id));
            const newOnes = sliced.filter((s) => !existingIds.has(s.id));
            return [...prev, ...newOnes];
          });
        } else {
          setSources(sliced);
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
    if (!isStaticMode) {
      fetchSources(1);
    }
  }, [isStaticMode, fetchSources]);

  useEffect(() => {
    if (!liveNewSources || liveNewSources.length === 0) return;

    setSources((prev) => {
      const existingIds = new Set(prev.map((s) => s.id));
      const trulyNew = liveNewSources.filter((s) => !existingIds.has(s.id));
      if (trulyNew.length === 0) return prev;
      return [...trulyNew, ...prev];
    });
    setTotal((t) => t + liveNewSources.length);

    liveNewSources.forEach((s) => {
      setNewSourceIds((prev) => new Set(Array.from(prev).concat(s.id)));
      const timer = setTimeout(() => {
        setNewSourceIds((prev) => {
          const next = new Set(Array.from(prev));
          next.delete(s.id);
          return next;
        });
        newSourceTimers.current.delete(s.id);
      }, 3000);
      newSourceTimers.current.set(s.id, timer);
    });
  }, [liveNewSources]);

  useEffect(() => {
    const timers = newSourceTimers.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (isStaticMode && initialSources) {
      setSources(initialSources);
      setTotal(initialSources.length);
    }
  }, [isStaticMode, initialSources]);

  const filteredSources = sources.filter((s) => {
    if (typeFilter !== 'all' && s.source_type !== typeFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const inTitle = (s.title ?? '').toLowerCase().includes(q);
      const inUrl = (s.url ?? '').toLowerCase().includes(q);
      const inVenue = (s.venue ?? '').toLowerCase().includes(q);
      if (!inTitle && !inUrl && !inVenue) return false;
    }
    return true;
  });

  async function handleLoadMore() {
    const nextPage = page + 1;
    setPage(nextPage);
    setLoadingMore(true);
    await fetchSources(nextPage, true);
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const typeFilters: { value: SourceTypeFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'web', label: 'Web' },
    { value: 'academic', label: 'Academic' },
    { value: 'document', label: 'Document' },
    { value: 'news', label: 'News' },
  ];

  return (
    <>
      <div className="space-y-4">
        {/* Summary + Search + Filter Pills */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              Collected sources
            </span>
            <span className="font-mono">
              {total} total
              {filteredSources.length !== total && ` · ${filteredSources.length} shown`}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {typeFilters.map((f) => {
                const active = typeFilter === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setTypeFilter(f.value)}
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

            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, URL, or venue…"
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
          </div>
        </div>

        {/* Empty State */}
        {filteredSources.length === 0 && (
          <div className="rounded-xl border border-border bg-surface-sunken px-4 py-8 text-center text-sm text-muted-foreground">
            {sources.length === 0 ? (
              <>
                <p className="text-foreground font-medium">No sources collected yet.</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Retrieved URLs, academic papers, and uploaded documents appear here.
                </p>
              </>
            ) : (
              'No sources match the current filters.'
            )}
          </div>
        )}

        {/* Dense List */}
        <div className="space-y-2">
          {filteredSources.map((source) => (
            <SourceRow
              key={source.id}
              source={source}
              isNew={newSourceIds.has(source.id)}
              onClick={setSelectedSource}
            />
          ))}
        </div>

        {hasMore && !searchQuery && typeFilter === 'all' && (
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
            <span>{loadingMore ? 'Loading…' : 'Load more sources'}</span>
          </Button>
        )}
      </div>

      <SourceDetailDrawer
        source={selectedSource}
        onClose={() => setSelectedSource(null)}
      />
    </>
  );
}
