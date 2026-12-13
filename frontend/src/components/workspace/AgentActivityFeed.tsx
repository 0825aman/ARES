'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { getActivity } from '@/lib/api/runs';
import type { AgentEvent } from '@/lib/types/run';

const MAX_EVENTS = 250;
const POLL_INTERVAL = 3000;

interface AgentActivityFeedProps {
  projectId: string;
  runId: string;
  liveEvents?: AgentEvent[];
  initialEvents?: AgentEvent[];
  sseConnected?: boolean;
  runCompleted?: boolean;
  defaultCollapsed?: boolean;
}

const AGENT_META: Record<
  string,
  { label: string; dotClass: string; textClass: string }
> = {
  planner: {
    label: 'Planner',
    dotClass: 'bg-agent-planner',
    textClass: 'text-agent-planner',
  },
  researcher: {
    label: 'Researcher',
    dotClass: 'bg-agent-researcher',
    textClass: 'text-agent-researcher',
  },
  supervisor: {
    label: 'Supervisor',
    dotClass: 'bg-agent-supervisor',
    textClass: 'text-agent-supervisor',
  },
  critic: {
    label: 'Critic',
    dotClass: 'bg-agent-critic',
    textClass: 'text-agent-critic',
  },
  system: {
    label: 'System',
    dotClass: 'bg-muted-foreground',
    textClass: 'text-muted-foreground',
  },
};

function formatPreciseTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '00:00:00';
  }
}

function deduplicateEvents(events: AgentEvent[]): AgentEvent[] {
  const seen = new Set<string>();
  return events.filter((e) => {
    if (seen.has(e.id)) return false;
    seen.add(e.id);
    return true;
  });
}

export function AgentActivityFeed({
  projectId,
  runId,
  liveEvents,
  initialEvents,
  sseConnected = false,
  runCompleted = false,
  defaultCollapsed = true,
}: AgentActivityFeedProps) {
  const [events, setEvents] = useState<AgentEvent[]>(initialEvents ?? []);
  const [total, setTotal] = useState(initialEvents?.length ?? 0);
  const [loading, setLoading] = useState(!initialEvents);
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [hasNewEvents, setHasNewEvents] = useState(false);
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>('all');

  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);

  useEffect(() => {
    if (initialEvents) return;
    let cancelled = false;

    async function fetchActivity() {
      try {
        const data = await getActivity(projectId, runId, MAX_EVENTS);
        if (!cancelled) {
          setEvents(data.events.slice(-MAX_EVENTS));
          setTotal(data.total);
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    }

    fetchActivity();
    return () => {
      cancelled = true;
    };
  }, [projectId, runId, initialEvents]);

  useEffect(() => {
    if (runCompleted || initialEvents) return;

    let cancelled = false;
    const interval = setInterval(async () => {
      try {
        const data = await getActivity(projectId, runId, MAX_EVENTS);
        if (!cancelled && data.events.length > 0) {
          setEvents((prev) => {
            const merged = deduplicateEvents([...prev, ...data.events]);
            return merged.length > MAX_EVENTS
              ? merged.slice(merged.length - MAX_EVENTS)
              : merged;
          });
          setTotal(data.total);
        }
      } catch {
        // Ignore transient poll errors
      }
    }, POLL_INTERVAL);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [projectId, runId, runCompleted, initialEvents]);

  useEffect(() => {
    if (!liveEvents || liveEvents.length === 0) return;
    setEvents((prev) => {
      const merged = deduplicateEvents([...prev, ...liveEvents]);
      return merged.length > MAX_EVENTS
        ? merged.slice(merged.length - MAX_EVENTS)
        : merged;
    });
    setTotal((t) => Math.max(t, liveEvents.length));

    if (!isAtBottomRef.current) {
      setHasNewEvents(true);
    }
  }, [liveEvents]);

  const handleScroll = useCallback(() => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    isAtBottomRef.current = atBottom;
    if (atBottom) setHasNewEvents(false);
  }, []);

  useEffect(() => {
    if (!collapsed && isAtBottomRef.current && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [events.length, collapsed]);

  function scrollToBottom() {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    isAtBottomRef.current = true;
    setHasNewEvents(false);
  }

  const filteredEvents = useMemo(() => {
    if (selectedAgentFilter === 'all') return events;
    return events.filter(
      (e) => e.agent_name.toLowerCase() === selectedAgentFilter.toLowerCase(),
    );
  }, [events, selectedAgentFilter]);

  const countLabel = total || events.length;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Collapsible Header Bar */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-center gap-2 text-[13px] font-medium text-foreground">
          {collapsed ? (
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
          )}
          <span>
            {collapsed
              ? `Show activity (${countLabel} event${countLabel === 1 ? '' : 's'})`
              : `Hide activity (${countLabel} event${countLabel === 1 ? '' : 's'})`}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              sseConnected ? 'bg-status-verified' : 'bg-muted-foreground',
            )}
            aria-hidden="true"
          />
          <span>{sseConnected ? 'Live stream' : 'Buffered'}</span>
        </span>
      </button>

      {!collapsed && (
        <div className="border-t border-border bg-surface-sunken">
          {/* Agent Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap px-4 py-2.5 border-b border-border">
            {(['all', 'planner', 'researcher', 'supervisor', 'critic'] as const).map(
              (agentKey) => {
                const active = selectedAgentFilter === agentKey;
                const meta = agentKey === 'all' ? null : AGENT_META[agentKey];
                return (
                  <button
                    key={agentKey}
                    type="button"
                    onClick={() => setSelectedAgentFilter(agentKey)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'border-primary/30 bg-primary-soft text-primary'
                        : 'border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground',
                    )}
                  >
                    {meta && (
                      <span
                        className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)}
                        aria-hidden="true"
                      />
                    )}
                    <span className="capitalize">
                      {agentKey === 'all' ? 'All agents' : meta?.label}
                    </span>
                  </button>
                );
              },
            )}
          </div>

          {/* Activity Stream Well */}
          <div className="relative">
            {loading && (
              <div className="p-4 space-y-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-8 rounded-lg border border-border bg-card ares-skeleton"
                  />
                ))}
              </div>
            )}

            {!loading && filteredEvents.length === 0 && (
              <div className="py-10 px-4 text-center text-xs text-muted-foreground">
                No activity events recorded yet for this filter.
              </div>
            )}

            {!loading && filteredEvents.length > 0 && (
              <div
                ref={scrollAreaRef}
                onScroll={handleScroll}
                className="max-h-72 overflow-y-auto px-4 py-2 divide-y divide-border font-mono text-xs"
              >
                {filteredEvents.map((event) => {
                  const meta =
                    AGENT_META[event.agent_name.toLowerCase()] ?? AGENT_META.system;

                  return (
                    <div
                      key={event.id}
                      className="py-2 flex items-start gap-3"
                    >
                      <span className="text-subtle-foreground tabular-nums shrink-0 pt-0.5">
                        {formatPreciseTime(event.created_at)}
                      </span>

                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 shrink-0 w-24 pt-0.5 font-medium',
                          meta.textClass,
                        )}
                      >
                        <span
                          className={cn('h-1.5 w-1.5 rounded-full shrink-0', meta.dotClass)}
                          aria-hidden="true"
                        />
                        <span className="truncate">{meta.label}</span>
                      </span>

                      <div className="flex-1 min-w-0">
                        <p className="font-sans text-[13px] leading-[19px] text-foreground">
                          {event.summary}
                        </p>
                        {event.iteration > 0 && (
                          <span className="inline-block mt-0.5 font-mono text-[11px] text-subtle-foreground">
                            Pass {event.iteration}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            )}

            {hasNewEvents && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={scrollToBottom}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-elevated"
              >
                <ChevronUp className="h-3.5 w-3.5" />
                <span>New activity</span>
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
