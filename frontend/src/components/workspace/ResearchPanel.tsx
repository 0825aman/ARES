'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  History,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils/cn';
import { formatRelativeDate } from '@/lib/utils/format';
import { ResearchForm } from './ResearchForm';
import { RunStatusCard } from './RunStatusCard';
import { MultiAgentStatusCard } from './MultiAgentStatusCard';
import { ResearchReportView } from './ResearchReportView';
import { RunHistory } from './RunHistory';
import { SourcePanel } from './SourcePanel';
import { EvidenceExplorer } from './EvidenceExplorer';
import { ClaimVerificationPanel } from './ClaimVerificationPanel';
import { CriticReviewPanel } from './CriticReviewPanel';
import { SSEConnectionIndicator } from './SSEConnectionIndicator';
import { ApprovalBanner } from './ApprovalBanner';
import { ApprovalModal } from './ApprovalModal';
import { ExportPanel } from './ExportPanel';
import { LiveBadge } from './LiveBadge';
import { useSSE } from '@/lib/hooks/useSSE';
import {
  getCitations,
  getClaims,
  getCriticReview,
  getEvidence,
  getPendingApproval,
  getReport,
  getRun,
  getRuns,
  getSources,
} from '@/lib/api/runs';
import type {
  AgentEvent,
  ApprovalRequest,
  Citation,
  Claim,
  CriticReview,
  EvidenceItem,
  ResearchReport,
  ResearchRun,
  RunStatus,
  Source,
} from '@/lib/types/run';

interface ResearchPanelProps {
  projectId: string;
  researchQuestion: string;
}

type PanelState = 'loading' | 'empty' | 'active' | 'completed' | 'failed';

interface Phase4Data {
  sources: Source[] | null;
  evidence: EvidenceItem[] | null;
  claims: Claim[] | null;
  criticReview: CriticReview | null;
  criticReviewMissing?: boolean;
  citations: Citation[] | null;
}

const EMPTY_PHASE4: Phase4Data = {
  sources: null,
  evidence: null,
  claims: null,
  criticReview: null,
  criticReviewMissing: false,
  citations: null,
};

function statusDotClass(status: RunStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-status-verified';
    case 'running':
      return 'bg-primary animate-pulse';
    case 'awaiting_approval':
      return 'bg-status-paused';
    case 'failed':
      return 'bg-status-failed';
    default:
      return 'bg-muted-foreground';
  }
}

function statusShortLabel(status: RunStatus): string {
  switch (status) {
    case 'awaiting_approval':
      return 'awaiting approval';
    case 'pending':
      return 'queued';
    default:
      return status;
  }
}

export function ResearchPanel({
  projectId,
  researchQuestion,
}: ResearchPanelProps) {
  const [state, setState] = useState<PanelState>('loading');
  const [runs, setRuns] = useState<ResearchRun[]>([]);
  const [activeRun, setActiveRun] = useState<ResearchRun | null>(null);
  const [report, setReport] = useState<ResearchReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [liveRun, setLiveRun] = useState<ResearchRun | null>(null);
  const [liveEvents, setLiveEvents] = useState<AgentEvent[]>([]);
  const [liveNewSources, setLiveNewSources] = useState<Source[]>([]);
  const [liveNewEvidence, setLiveNewEvidence] = useState<EvidenceItem[]>([]);

  const [pendingApproval, setPendingApproval] =
    useState<ApprovalRequest | null>(null);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('current');
  const [crossLinkSourceId, setCrossLinkSourceId] = useState<string | null>(
    null,
  );

  const [phase4, setPhase4] = useState<Phase4Data>(EMPTY_PHASE4);

  const hydrateRunView = useCallback(
    async (run: ResearchRun, keepTab = false) => {
      setActiveRun(run);
      setReport(null);
      setLiveRun(null);
      setLiveEvents([]);
      setLiveNewSources([]);
      setLiveNewEvidence([]);
      setPendingApproval(null);
      setApprovalModalOpen(false);
      setCrossLinkSourceId(null);
      setPhase4(EMPTY_PHASE4);

      if (
        run.status === 'pending' ||
        run.status === 'running' ||
        run.status === 'awaiting_approval'
      ) {
        setState('active');
        if (
          !keepTab ||
          ['claims', 'critic', 'citations'].includes(activeTab)
        ) {
          setActiveTab('current');
        }
        return;
      }

      if (run.status === 'completed') {
        setState('completed');
        const [reportRes, citationsRes] = await Promise.allSettled([
          getReport(projectId, run.id),
          getCitations(projectId, run.id),
        ]);
        if (reportRes.status === 'fulfilled') {
          setReport(reportRes.value);
        }
        if (citationsRes.status === 'fulfilled') {
          setPhase4((p) => ({ ...p, citations: citationsRes.value.citations }));
        }
        return;
      }

      setState('failed');
      if (
        !keepTab ||
        ['sources', 'evidence', 'claims', 'critic', 'citations'].includes(
          activeTab,
        )
      ) {
        setActiveTab('current');
      }
    },
    [projectId, activeTab],
  );

  const loadRuns = useCallback(async () => {
    try {
      const data = await getRuns(projectId);
      setRuns(data.items);

      if (data.items.length === 0) {
        setState('empty');
        return;
      }

      const target =
        (activeRun && data.items.find((r) => r.id === activeRun.id)) ||
        data.items[0];
      await hydrateRunView(target, true);
    } catch {
      setError('Cannot reach the backend. Make sure the API server is running.');
      setState('empty');
    }
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  // Lazy loaders bound cleanly to current activeRun
  const loadSources = useCallback(
    async (runOverride?: ResearchRun) => {
      const target = runOverride ?? activeRun;
      if (!target) return;
      try {
        const res = await getSources(projectId, target.id);
        setPhase4((p) => ({ ...p, sources: res.items }));
      } catch {
        setPhase4((p) => ({ ...p, sources: [] }));
      }
    },
    [projectId, activeRun],
  );

  const loadEvidence = useCallback(
    async (runOverride?: ResearchRun) => {
      const target = runOverride ?? activeRun;
      if (!target) return;
      try {
        const res = await getEvidence(projectId, target.id);
        setPhase4((p) => ({ ...p, evidence: res.items }));
      } catch {
        setPhase4((p) => ({ ...p, evidence: [] }));
      }
    },
    [projectId, activeRun],
  );

  const loadClaims = useCallback(
    async (runOverride?: ResearchRun) => {
      const target = runOverride ?? activeRun;
      if (!target) return;
      try {
        const res = await getClaims(projectId, target.id);
        setPhase4((p) => ({ ...p, claims: res.items }));
      } catch {
        setPhase4((p) => ({ ...p, claims: [] }));
      }
    },
    [projectId, activeRun],
  );

  const loadCriticReview = useCallback(
    async (runOverride?: ResearchRun) => {
      const target = runOverride ?? activeRun;
      if (!target) return;
      try {
        const res = await getCriticReview(projectId, target.id);
        setPhase4((p) => ({ ...p, criticReview: res }));
      } catch {
        setPhase4((p) => ({ ...p, criticReviewMissing: true }));
      }
    },
    [projectId, activeRun],
  );

  const loadCitations = useCallback(
    async (runOverride?: ResearchRun) => {
      const target = runOverride ?? activeRun;
      if (!target) return;
      try {
        const res = await getCitations(projectId, target.id);
        setPhase4((p) => ({ ...p, citations: res.citations }));
      } catch {
        setPhase4((p) => ({ ...p, citations: [] }));
      }
    },
    [projectId, activeRun],
  );

  // Switch active run across all workspace tabs in place
  async function handleSelectRun(nextRun: ResearchRun, jumpToCurrent = false) {
    const targetTab = jumpToCurrent ? 'current' : activeTab;
    if (jumpToCurrent) setActiveTab('current');
    await hydrateRunView(nextRun, !jumpToCurrent);

    if (targetTab === 'sources') {
      void loadSources(nextRun);
    } else if (targetTab === 'evidence') {
      void loadEvidence(nextRun);
    } else if (targetTab === 'claims' && nextRun.status === 'completed') {
      void loadClaims(nextRun);
    } else if (
      targetTab === 'critic' &&
      nextRun.status === 'completed' &&
      nextRun.workflow_mode === 'multi_agent'
    ) {
      void loadCriticReview(nextRun);
    } else if (targetTab === 'citations' && nextRun.status === 'completed') {
      void loadCitations(nextRun);
    }
  }

  // Load pending approval when run enters awaiting_approval
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const runToCheck = liveRun ?? activeRun;
    if (!runToCheck || runToCheck.status !== 'awaiting_approval') return;
    getPendingApproval(projectId, runToCheck.id)
      .then((approval) => setPendingApproval(approval))
      .catch(() => {
        /* ignore */
      });
  }, [liveRun?.status, activeRun?.status, projectId, activeRun?.id, liveRun?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const isRunActive =
    state === 'active' &&
    activeRun !== null &&
    (activeRun.status === 'pending' ||
      activeRun.status === 'running' ||
      activeRun.status === 'awaiting_approval');

  const { connected: sseConnected } = useSSE(
    isRunActive ? (activeRun?.id ?? null) : null,
    isRunActive ? projectId : null,
    {
      onRunStatusChanged: (data) => {
        const payload = data as { status?: string; current_stage?: string };
        if (activeRun && payload.status) {
          setLiveRun((prev) => {
            const base = prev ?? activeRun;
            return {
              ...base,
              status: (payload.status as ResearchRun['status']) ?? base.status,
              current_stage: payload.current_stage ?? base.current_stage,
            };
          });
        }
      },
      onActivityEvent: (data) => {
        const event = data as AgentEvent;
        if (event?.id) {
          setLiveEvents((prev) => {
            if (prev.some((e) => e.id === event.id)) return prev;
            return [...prev, event];
          });
        }
      },
      onSourceAdded: (data) => {
        const source = data as Source;
        if (source?.id) {
          setLiveNewSources((prev) => {
            if (prev.some((s) => s.id === source.id)) return prev;
            return [source, ...prev];
          });
        }
      },
      onEvidenceAdded: (data) => {
        const item = data as EvidenceItem;
        if (item?.id) {
          setLiveNewEvidence((prev) => {
            if (prev.some((e) => e.id === item.id)) return prev;
            return [item, ...prev];
          });
        }
      },
      onApprovalRequired: (data) => {
        const payload = data as {
          approval_id?: string;
          checkpoint_name?: string;
          node_name?: string;
          context_snapshot?: Record<string, unknown>;
        };
        if (payload?.approval_id && activeRun) {
          const now = new Date().toISOString();
          setPendingApproval({
            id: payload.approval_id,
            run_id: activeRun.id,
            checkpoint_name: payload.checkpoint_name ?? '',
            node_name: payload.node_name ?? '',
            context_snapshot: payload.context_snapshot ?? {},
            status: 'pending',
            decision: null,
            decision_notes: null,
            created_at: now,
            decided_at: null,
            expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          });
        }
      },
      onApprovalResolved: (data) => {
        const payload = data as { run_continuing?: boolean };
        if (!payload?.run_continuing) {
          void loadRuns();
        }
        setPendingApproval(null);
        setApprovalModalOpen(false);
      },
      onRunCompleted: (data) => {
        const payload = data as { run_id?: string };
        if (activeRun && payload.run_id === activeRun.id) {
          void loadRuns();
        }
      },
      onRunFailed: (data) => {
        const payload = data as { run_id?: string };
        if (activeRun && payload.run_id === activeRun.id) {
          void loadRuns();
        }
      },
    },
  );

  useEffect(() => {
    if (state !== 'active' || !activeRun) return;

    let cancelled = false;
    const pollInterval = setInterval(async () => {
      try {
        const updated = await getRun(projectId, activeRun.id);
        if (cancelled) return;
        setActiveRun((prev) => (prev ? { ...prev, ...updated } : updated));
        setLiveRun((prev) => (prev ? { ...prev, ...updated } : updated));
        if (updated.status === 'completed' || updated.status === 'failed') {
          void loadRuns();
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(pollInterval);
    };
  }, [state, activeRun?.id, projectId, loadRuns]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleRunStarted(run: ResearchRun) {
    setRuns((prev) => [run, ...prev]);
    setActiveTab('current');
    void hydrateRunView(run, false);
  }

  function handleOpenSourceFromCitation(sourceId: string) {
    setCrossLinkSourceId(sourceId);
    setActiveTab('sources');
    if (state === 'completed' && phase4.sources === null) {
      void loadSources();
    }
  }

  if (state === 'loading') {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56 rounded-full" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-status-failed/35 bg-status-failed-soft px-4 py-3 text-sm text-status-failed">
        {error}
      </div>
    );
  }

  if (state === 'empty') {
    return (
      <ResearchForm
        projectId={projectId}
        defaultQuestion={researchQuestion}
        onRunStarted={handleRunStarted}
      />
    );
  }

  const isCompleted = state === 'completed';
  const isMultiAgent = activeRun?.workflow_mode === 'multi_agent';
  const activeRunIdx = activeRun
    ? runs.findIndex((r) => r.id === activeRun.id)
    : 0;
  const activeRunNumber =
    activeRunIdx >= 0 ? runs.length - activeRunIdx : runs.length;

  return (
    <>
      <div className="space-y-4">
        {/* Run Switcher & Live SSE Bar */}
        {activeRun && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Switch research run"
                  className="inline-flex h-8 items-center gap-2 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full shrink-0',
                      statusDotClass(activeRun.status),
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    Run {activeRunNumber} · {statusShortLabel(activeRun.status)} ·{' '}
                    {formatRelativeDate(activeRun.created_at)}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="start" className="w-80 p-1.5">
                <DropdownMenuLabel className="flex items-center justify-between px-2 py-1 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5" />
                    <span>Mission runs</span>
                  </span>
                  <span className="font-mono text-[11px] text-subtle-foreground">
                    {runs.length} total
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                <DropdownMenuRadioGroup
                  value={activeRun.id}
                  onValueChange={(id) => {
                    const target = runs.find((r) => r.id === id);
                    if (target) void handleSelectRun(target);
                  }}
                >
                  {runs.map((run, idx) => {
                    const num = runs.length - idx;
                    return (
                      <DropdownMenuRadioItem
                        key={run.id}
                        value={run.id}
                        className="cursor-pointer py-2 text-xs"
                      >
                        <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={cn(
                                'h-2 w-2 rounded-full shrink-0',
                                statusDotClass(run.status),
                              )}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-foreground truncate">
                              Run {num} · {statusShortLabel(run.status)}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] text-subtle-foreground shrink-0">
                            {formatRelativeDate(run.created_at)}
                          </span>
                        </div>
                      </DropdownMenuRadioItem>
                    );
                  })}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex items-center gap-3">
              {activeRun.total_tokens_used > 0 && (
                <span className="font-mono text-xs text-muted-foreground">
                  {activeRun.total_tokens_used.toLocaleString()} tok
                </span>
              )}
              {state === 'active' && (
                <SSEConnectionIndicator connected={sseConnected} />
              )}
            </div>
          </div>
        )}

        {/* Workspace Underline Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex items-center justify-between border-b border-border mb-5">
            <TabsList className="border-b-0 overflow-x-auto no-scrollbar flex-nowrap max-w-full">
              <TabsTrigger value="current">
                {state === 'active' ? 'Progress' : 'Report'}
              </TabsTrigger>

              {(isCompleted || state === 'active') && activeRun && (
                <>
                  <TabsTrigger
                    value="sources"
                    onClick={() => {
                      if (isCompleted && phase4.sources === null) {
                        void loadSources();
                      }
                    }}
                  >
                    <span>Sources</span>
                    {state === 'active' && liveNewSources.length > 0 ? (
                      <LiveBadge count={liveNewSources.length} active />
                    ) : phase4.sources !== null && phase4.sources.length > 0 ? (
                      <sup className="ml-1 font-mono text-[10px] text-muted-foreground">
                        {phase4.sources.length}
                      </sup>
                    ) : null}
                  </TabsTrigger>

                  <TabsTrigger
                    value="evidence"
                    onClick={() => {
                      if (isCompleted && phase4.evidence === null) {
                        void loadEvidence();
                      }
                    }}
                  >
                    <span>Evidence</span>
                    {state === 'active' && liveNewEvidence.length > 0 ? (
                      <LiveBadge count={liveNewEvidence.length} active />
                    ) : phase4.evidence !== null &&
                      phase4.evidence.length > 0 ? (
                      <sup className="ml-1 font-mono text-[10px] text-muted-foreground">
                        {phase4.evidence.length}
                      </sup>
                    ) : null}
                  </TabsTrigger>
                </>
              )}

              {isCompleted && (
                <>
                  <TabsTrigger
                    value="claims"
                    onClick={() => {
                      if (phase4.claims === null) void loadClaims();
                    }}
                  >
                    <span>Claims</span>
                    {phase4.claims !== null && phase4.claims.length > 0 && (
                      <sup className="ml-1 font-mono text-[10px] text-muted-foreground">
                        {phase4.claims.length}
                      </sup>
                    )}
                  </TabsTrigger>

                  {isMultiAgent && (
                    <TabsTrigger
                      value="critic"
                      onClick={() => {
                        if (
                          phase4.criticReview === null &&
                          !phase4.criticReviewMissing
                        ) {
                          void loadCriticReview();
                        }
                      }}
                    >
                      Critic review
                    </TabsTrigger>
                  )}

                  <TabsTrigger
                    value="citations"
                    onClick={() => {
                      if (phase4.citations === null) void loadCitations();
                    }}
                  >
                    <span>Citations</span>
                    {phase4.citations !== null &&
                      phase4.citations.length > 0 && (
                        <sup className="ml-1 font-mono text-[10px] text-muted-foreground">
                          {phase4.citations.length}
                        </sup>
                      )}
                  </TabsTrigger>
                </>
              )}

              <TabsTrigger value="history">
                <span>Runs</span>
                <sup className="ml-1 font-mono text-[10px] text-muted-foreground">
                  {runs.length}
                </sup>
              </TabsTrigger>

              <TabsTrigger value="new">New run</TabsTrigger>
            </TabsList>
          </div>

          {/* ── Progress / Report Tab ──────────────────────────────────────── */}
          <TabsContent value="current" className="mt-0">
            {state === 'active' && pendingApproval && activeRun && (
              <ApprovalBanner
                approval={pendingApproval}
                onOpenModal={() => setApprovalModalOpen(true)}
              />
            )}

            {state === 'active' &&
              activeRun &&
              (isMultiAgent ? (
                <MultiAgentStatusCard
                  projectId={projectId}
                  initialRun={activeRun}
                  liveRun={liveRun}
                  liveEvents={liveEvents.length > 0 ? liveEvents : undefined}
                  liveSources={
                    liveNewSources.length > 0 ? liveNewSources : undefined
                  }
                  sseConnected={sseConnected}
                  onRunCompleted={loadRuns}
                  onViewSources={() => setActiveTab('sources')}
                />
              ) : (
                <RunStatusCard
                  projectId={projectId}
                  initialRun={activeRun}
                  liveRun={liveRun}
                  sseConnected={sseConnected}
                  onRunCompleted={loadRuns}
                />
              ))}

            {state === 'completed' && report && activeRun && (
              <ResearchReportView
                report={report}
                citations={phase4.citations ?? []}
                onOpenSource={handleOpenSourceFromCitation}
                headerActions={
                  <ExportPanel
                    projectId={projectId}
                    runId={activeRun.id}
                    reportId={report.id}
                  />
                }
              />
            )}

            {state === 'completed' && !report && activeRun && (
              <div className="rounded-xl border border-border bg-surface-sunken px-4 py-6 text-sm text-muted-foreground">
                Synthesis report is not available for this run.
              </div>
            )}

            {state === 'failed' && activeRun && (
              <div className="rounded-xl border border-status-failed/35 bg-status-failed-soft px-4 py-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-medium text-status-failed">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Research run failed</span>
                </div>
                {activeRun.error_message && (
                  <p className="text-xs leading-[18px] text-status-failed/90 pl-6">
                    {activeRun.error_message}
                  </p>
                )}
              </div>
            )}
          </TabsContent>

          {/* ── Sources Tab ────────────────────────────────────────────────── */}
          <TabsContent value="sources" className="mt-0">
            {activeRun &&
              (state === 'active' ? (
                <SourcePanel
                  projectId={projectId}
                  runId={activeRun.id}
                  liveNewSources={
                    liveNewSources.length > 0 ? liveNewSources : undefined
                  }
                  openSourceId={crossLinkSourceId}
                  onSourceOpened={() => setCrossLinkSourceId(null)}
                />
              ) : phase4.sources === null ? (
                <Skeleton className="h-32 w-full rounded-xl" />
              ) : (
                <SourcePanel
                  sources={phase4.sources}
                  projectId={projectId}
                  runId={activeRun.id}
                  openSourceId={crossLinkSourceId}
                  onSourceOpened={() => setCrossLinkSourceId(null)}
                />
              ))}
          </TabsContent>

          {/* ── Evidence Tab ───────────────────────────────────────────────── */}
          <TabsContent value="evidence" className="mt-0">
            {activeRun &&
              (state === 'active' ? (
                <EvidenceExplorer
                  projectId={projectId}
                  runId={activeRun.id}
                  liveNewEvidence={
                    liveNewEvidence.length > 0 ? liveNewEvidence : undefined
                  }
                  onOpenSource={handleOpenSourceFromCitation}
                />
              ) : phase4.evidence === null ? (
                <Skeleton className="h-32 w-full rounded-xl" />
              ) : (
                <EvidenceExplorer
                  evidence={phase4.evidence}
                  onOpenSource={handleOpenSourceFromCitation}
                />
              ))}
          </TabsContent>

          {/* ── Claims Tab ─────────────────────────────────────────────────── */}
          <TabsContent value="claims" className="mt-0">
            {phase4.claims === null ? (
              <Skeleton className="h-32 w-full rounded-xl" />
            ) : (
              <ClaimVerificationPanel claims={phase4.claims} />
            )}
          </TabsContent>

          {/* ── Critic Review Tab ──────────────────────────────────────────── */}
          <TabsContent value="critic" className="mt-0">
            {phase4.criticReviewMissing ? (
              <div className="rounded-xl border border-border bg-surface-sunken px-4 py-8 text-center text-sm text-muted-foreground">
                <p className="font-medium text-foreground">
                  No critic review for this run.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Critic reviews are produced only by multi-agent swarm runs.
                </p>
              </div>
            ) : phase4.criticReview === null ? (
              <Skeleton className="h-32 w-full rounded-xl" />
            ) : (
              <CriticReviewPanel review={phase4.criticReview} />
            )}
          </TabsContent>

          {/* ── Citations Tab ──────────────────────────────────────────────── */}
          <TabsContent value="citations" className="mt-0">
            {phase4.citations === null ? (
              <Skeleton className="h-32 w-full rounded-xl" />
            ) : phase4.citations.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface-sunken px-4 py-8 text-center text-sm text-muted-foreground">
                <p className="font-medium text-foreground">
                  No citations recorded for this run.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Citations are indexed after claim verification and synthesis.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-muted-foreground">
                    {phase4.citations.length} citation
                    {phase4.citations.length === 1 ? '' : 's'}
                  </span>
                  {phase4.citations.filter((c) => c.is_verified).length > 0 && (
                    <Badge tone="status-verified" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>
                        {phase4.citations.filter((c) => c.is_verified).length}{' '}
                        verified
                      </span>
                    </Badge>
                  )}
                </div>

                <div className="divide-y divide-border rounded-xl border border-border bg-card">
                  {phase4.citations.map((citation) => (
                    <div
                      key={citation.id}
                      className="flex items-start gap-3 px-4 py-3 text-sm"
                    >
                      <span className="mt-0.5 inline-flex shrink-0 items-center rounded-full border border-primary/25 bg-primary-soft px-2 py-0.5 font-mono text-[11px] font-medium text-primary">
                        {citation.citation_key}
                      </span>

                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-xs leading-[19px] text-foreground">
                          {citation.apa_formatted ??
                            citation.ieee_formatted ??
                            'No formatted citation available.'}
                        </p>
                        {citation.url && (
                          <a
                            href={citation.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline break-all"
                          >
                            <span>{citation.url}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        )}
                      </div>

                      <span className="shrink-0 pt-0.5">
                        {citation.is_verified ? (
                          <CheckCircle2
                            className="h-4 w-4 text-status-verified"
                            aria-label="Verified citation"
                          />
                        ) : (
                          <XCircle
                            className="h-4 w-4 text-subtle-foreground"
                            aria-label="Unverified citation"
                          />
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* ── Runs History Tab ───────────────────────────────────────────── */}
          <TabsContent value="history" className="mt-0">
            <RunHistory
              projectId={projectId}
              runs={runs}
              activeRunId={activeRun?.id}
              onSelectRun={(run) => void handleSelectRun(run, true)}
            />
          </TabsContent>

          {/* ── New Run Tab ────────────────────────────────────────────────── */}
          <TabsContent value="new" className="mt-0">
            <ResearchForm
              projectId={projectId}
              defaultQuestion={researchQuestion}
              onRunStarted={handleRunStarted}
            />
          </TabsContent>
        </Tabs>
      </div>

      {activeRun && (
        <ApprovalModal
          open={approvalModalOpen}
          approval={pendingApproval}
          projectId={projectId}
          runId={activeRun.id}
          onClose={() => setApprovalModalOpen(false)}
          onResolved={(decision) => {
            setPendingApproval(null);
            setApprovalModalOpen(false);
            if (decision === 'rejected') {
              void loadRuns();
            }
          }}
        />
      )}
    </>
  );
}
