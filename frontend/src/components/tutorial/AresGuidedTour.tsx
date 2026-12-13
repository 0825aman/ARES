'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FolderOpen,
  LayoutDashboard,
  Plus,
  Settings,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

export interface TourStep {
  id: string;
  title: string;
  label: string;
  route: string;
  target: string;
  icon: LucideIcon;
  summary: string;
  keynotes: string[];
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'mission-control',
    title: 'Mission Control',
    label: 'Overview',
    route: '/',
    target: 'nav-dashboard',
    icon: LayoutDashboard,
    summary:
      'Start investigations quickly and review mission totals, live token utilization, and recent research activity.',
    keynotes: [
      'Launch new questions directly from the composer or + New mission button.',
      'Track active, completed, and queued missions in one glance.',
      'Check live system status and measured API latency from the header.',
    ],
  },
  {
    id: 'missions-ledger',
    title: 'Missions Ledger',
    label: 'Archive',
    route: '/projects',
    target: 'nav-projects',
    icon: FolderOpen,
    summary:
      'Browse, filter, and search every investigation across research domains and completion states.',
    keynotes: [
      'Filter missions by status or domain category and sort chronologically.',
      'Jump directly into any mission workspace to inspect sources and runs.',
    ],
  },
  {
    id: 'dispatch-mission',
    title: 'New Mission',
    label: 'Launch',
    route: '/projects/new',
    target: 'new-mission',
    icon: Plus,
    summary:
      'Frame your research question, attach context constraints, and choose from 40 supported output languages.',
    keynotes: [
      'Configure single-pass sequential execution or full 4-agent swarm critique.',
      'Upload local PDF, DOCX, or TXT briefings up to 20 MB inside the workspace.',
    ],
  },
  {
    id: 'token-tracker',
    title: 'Token Usage',
    label: 'Observability',
    route: '/tokens',
    target: 'nav-tokens',
    icon: Zap,
    summary:
      'Analyze cumulative token distribution across agents, model runs, and time.',
    keynotes: [
      'Review Planner, Researcher, Supervisor, and Critic token proportions.',
      'Inspect burn timelines, top runs leaderboard, and backfill coverage.',
    ],
  },
  {
    id: 'evaluations-dashboard',
    title: 'Evaluations',
    label: 'Quality',
    route: '/evaluations',
    target: 'nav-evaluations',
    icon: Activity,
    summary:
      'Track accuracy, RAG faithfulness, agentic planning, safety checks, latency, and agent scorecards.',
    keynotes: [
      'Inspect six evaluation dimensions and multi-agent benchmark scores.',
      'Run custom text checks directly against live evaluation metrics.',
    ],
  },
  {
    id: 'system-settings',
    title: 'Settings',
    label: 'Diagnostics',
    route: '/settings',
    target: 'nav-settings',
    icon: Settings,
    summary:
      'Run live backend health probes, inspect guardrail policies, and review swarm architecture details.',
    keynotes: [
      'Verify API reachability and round-trip latency on demand.',
      'Inspect active security barriers and multi-agent swarm responsibilities.',
    ],
  },
  {
    id: 'ready-to-research',
    title: 'Ready to Research',
    label: 'Complete',
    route: '/',
    target: 'new-mission',
    icon: Sparkles,
    summary:
      'Your workspace is ready. Every synthesis pairs readable prose with numbered source citations.',
    keynotes: [
      'Click any [SOURCE N] citation chip in a report to inspect exact retrieved passages.',
      'Export finished reports in PDF, Word (DOCX), or Markdown anytime.',
      'Re-open this tour anytime from Product tour in the sidebar footer.',
    ],
  },
];

const LOCAL_STORAGE_KEY = 'ares_tour_completed_v1';

interface PopoverCoords {
  top: number;
  left: number;
  arrowTop: number;
}

export function AresGuidedTour() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const currentStep = TOUR_STEPS[currentStepIndex];

  // Auto-launch once on non-login pages if never completed
  useEffect(() => {
    if (pathname === '/login') {
      setIsOpen(false);
      return;
    }

    try {
      const hasSeenTour = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!hasSeenTour) {
        const timer = setTimeout(() => {
          setIsOpen(true);
        }, 700);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage errors
    }
  }, [pathname]);

  // Listen for manual tour trigger
  useEffect(() => {
    const handleStartTour = () => {
      if (pathname === '/login') return;
      setCurrentStepIndex(0);
      setIsOpen(true);
      router.push(TOUR_STEPS[0].route);
    };

    window.addEventListener('ares:start-tour', handleStartTour);
    return () => window.removeEventListener('ares:start-tour', handleStartTour);
  }, [pathname, router]);

  // Sync mobile WXO suppression attribute while open
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isOpen) {
      document.documentElement.dataset.wxoTourOpen = 'true';
    } else {
      delete document.documentElement.dataset.wxoTourOpen;
    }
    return () => {
      delete document.documentElement.dataset.wxoTourOpen;
    };
  }, [isOpen]);

  // Compute anchored desktop coach-mark coordinates next to sidebar item
  const updateAnchorPosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const mobile = window.innerWidth < 768;
    setIsMobile(mobile);
    if (mobile || !isOpen) {
      setCoords(null);
      return;
    }

    const selector = `[data-tour-target="${currentStep.target}"]`;
    const targetEl = document.querySelector<HTMLElement>(selector);
    const cardWidth = 380;
    const estimatedHeight = 360;

    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const maxTop = Math.max(72, window.innerHeight - estimatedHeight - 24);
        const top = Math.min(Math.max(72, rect.top - 16), maxTop);
        const left = Math.min(rect.right + 16, window.innerWidth - cardWidth - 24);
        const arrowTop = Math.max(20, Math.min(rect.top + rect.height / 2 - top - 6, 180));
        setCoords({ top, left, arrowTop });
        return;
      }
    }

    setCoords({ top: 88, left: 264, arrowTop: 28 });
  }, [currentStep.target, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    updateAnchorPosition();
    const rafId = window.requestAnimationFrame(updateAnchorPosition);
    window.addEventListener('resize', updateAnchorPosition);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateAnchorPosition);
    };
  }, [isOpen, pathname, currentStepIndex, updateAnchorPosition]);

  const handleSkip = useCallback(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setIsOpen(false);
  }, []);

  // Escape key dismissal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleSkip]);

  if (!isOpen || pathname === '/login') {
    return null;
  }

  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === TOUR_STEPS.length - 1;
  const StepIcon = currentStep.icon;
  const progressPercent = Math.round(((currentStepIndex + 1) / TOUR_STEPS.length) * 100);

  const handleNext = () => {
    if (isLastStep) {
      handleSkip();
      if (pathname !== '/') {
        router.push('/');
      }
      return;
    }
    const nextIndex = currentStepIndex + 1;
    setCurrentStepIndex(nextIndex);
    const nextStep = TOUR_STEPS[nextIndex];
    if (pathname !== nextStep.route) {
      router.push(nextStep.route);
    }
  };

  const handlePrev = () => {
    if (isFirstStep) return;
    const prevIndex = currentStepIndex - 1;
    setCurrentStepIndex(prevIndex);
    const prevStep = TOUR_STEPS[prevIndex];
    if (pathname !== prevStep.route) {
      router.push(prevStep.route);
    }
  };

  const cardBody = (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary-soft text-primary">
            <StepIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                {currentStep.label}
              </span>
              <span className="text-muted-foreground">
                Step {currentStepIndex + 1} of {TOUR_STEPS.length}
              </span>
            </div>
            <h3 className="mt-1 text-[15px] font-medium leading-[22px] text-foreground">
              {currentStep.title}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          title="Close tour"
          aria-label="Close tour"
          className="rounded-lg p-1 text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <Progress value={progressPercent} />

      <p className="rounded-lg border border-border bg-surface-sunken px-3 py-2.5 text-[13px] leading-[20px] text-muted-foreground">
        {currentStep.summary}
      </p>

      <ul className="space-y-2 text-[13px] leading-[19px] text-foreground">
        {currentStep.keynotes.map((note, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-verified" />
            <span>{note}</span>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between border-t border-border pt-3">
        <button
          type="button"
          onClick={handleSkip}
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1"
        >
          Skip tour
        </button>

        <div className="flex items-center gap-2">
          {!isFirstStep && (
            <Button variant="secondary" size="sm" onClick={handlePrev}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={handleNext}>
            <span>{isLastStep ? 'Get started' : 'Next'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div
        className="fixed inset-0 z-tour bg-surface-scrim/50 backdrop-blur-[1px] transition-opacity duration-200"
        onClick={handleSkip}
        aria-hidden="true"
      />

      {isMobile ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ARES Guided Onboarding Tour"
          className="fixed inset-x-0 bottom-0 z-tour max-h-[82vh] overflow-y-auto rounded-t-2xl border-t border-border bg-popover p-5 text-foreground shadow-elevated transition-transform duration-200 ease-out"
        >
          <div
            aria-hidden="true"
            className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong"
          />
          {cardBody}
        </div>
      ) : (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ARES Guided Onboarding Tour"
          style={{
            top: coords?.top ?? 88,
            left: coords?.left ?? 264,
          }}
          className="fixed z-tour w-[380px] max-w-[calc(100vw-32px)] rounded-xl border border-border bg-popover p-5 text-foreground shadow-elevated transition-[top,left] duration-200 ease-out"
        >
          {coords && (
            <span
              aria-hidden="true"
              style={{ top: coords.arrowTop }}
              className="absolute -left-1.5 h-3 w-3 rotate-45 border-b border-l border-border bg-popover"
            />
          )}
          {cardBody}
        </div>
      )}
    </>
  );
}

/**
 * Programmatically trigger the ARES guided product tour from anywhere.
 */
export function startAresTour() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ares:start-tour'));
  }
}
