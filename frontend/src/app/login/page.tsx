'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/hooks/useAuth';

const SWARM_AGENTS = [
  {
    name: 'Planner',
    dotClass: 'bg-agent-planner',
    description: 'Decomposes complex questions into structured sub-tasks.',
  },
  {
    name: 'Researcher',
    dotClass: 'bg-agent-researcher',
    description: 'Retrieves primary sources and extracts attributable passages.',
  },
  {
    name: 'Supervisor',
    dotClass: 'bg-agent-supervisor',
    description: 'Coordinates coverage depth across iterative search passes.',
  },
  {
    name: 'Critic',
    dotClass: 'bg-agent-critic',
    description: 'Verifies claims for provenance, gaps, and contradictions.',
  },
] as const;

export default function LoginPage() {
  const { startSession } = useAuth();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotionPreference = () => {
      const reduced = mediaQuery.matches;
      setPrefersReducedMotion(reduced);
      const video = videoRef.current;
      if (!video) return;
      if (reduced) {
        video.pause();
      } else {
        video.defaultMuted = true;
        video.muted = true;
        video.play().catch(() => {
          // Autoplay policy fallback
        });
      }
    };

    syncMotionPreference();
    mediaQuery.addEventListener('change', syncMotionPreference);
    return () => mediaQuery.removeEventListener('change', syncMotionPreference);
  }, []);

  async function handleStartResearch() {
    setIsSubmitting(true);
    try {
      if (startSession) {
        await startSession();
      } else if (typeof document !== 'undefined') {
        document.cookie =
          'ares_session=ares_guest_session; path=/; max-age=86400; SameSite=Lax';
      }
      router.push('/');
    } catch {
      if (typeof document !== 'undefined') {
        document.cookie =
          'ares_session=ares_guest_session; path=/; max-age=86400; SameSite=Lax';
      }
      router.push('/');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-between bg-background px-4 py-10 text-foreground sm:px-6 overflow-hidden">
      {/* Ambient Video Backdrop (paused/swapped to poster when prefers-reduced-motion) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      >
        {!prefersReducedMotion && (
          <video
            ref={videoRef}
            src="/ares-reveal.webm"
            poster="/ares-logo.png"
            autoPlay
            muted
            playsInline
            loop
            preload="metadata"
            className="h-full w-full object-cover opacity-15 dark:opacity-25 motion-reduce:hidden"
          />
        )}
        <div
          className={
            prefersReducedMotion
              ? 'flex h-full w-full items-center justify-center'
              : 'hidden h-full w-full items-center justify-center motion-reduce:flex'
          }
        >
          <img
            src="/ares-logo.png"
            alt=""
            className="h-72 w-72 object-contain opacity-15"
          />
        </div>
        {/* Clean Vignette to Background Canvas */}
        <div className="absolute inset-0 bg-gradient-to-b from-background/95 via-background/70 to-background" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-transparent to-background/90" />
      </div>

      {/* Centered Editorial Entry */}
      <div className="relative z-10 my-auto flex w-full max-w-xl flex-col items-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-card/85 p-2.5 backdrop-blur-sm">
          <img
            src="/ares-logo.png"
            alt="ARES Logo"
            className="h-full w-full object-contain"
          />
        </div>

        <p className="mt-4 text-xs font-medium tracking-[0.04em] text-muted-foreground">
          ARES
        </p>

        <h1 className="mt-2 font-serif text-[36px] leading-[44px] font-medium tracking-[-0.02em] text-foreground">
          Research you can verify.
        </h1>

        <p className="mt-3 max-w-md text-[15px] leading-[24px] text-muted-foreground">
          Autonomous multi-agent investigation that turns open-ended questions into cited, auditable reports.
        </p>

        <div className="mt-7">
          <Button
            variant="primary"
            size="lg"
            onClick={handleStartResearch}
            disabled={isSubmitting}
            className="px-7"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Starting workspace…</span>
              </>
            ) : (
              <>
                <span>Start research</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>

        {/* Quiet 4-Agent Swarm Summary */}
        <ul className="mt-12 grid w-full max-w-lg grid-cols-1 gap-x-8 gap-y-4 border-t border-border pt-7 text-left sm:grid-cols-2">
          {SWARM_AGENTS.map((agent) => (
            <li key={agent.name} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${agent.dotClass}`}
              />
              <div className="min-w-0">
                <p className="text-[13px] font-medium leading-[18px] text-foreground">
                  {agent.name}
                </p>
                <p className="text-[12px] leading-[18px] text-muted-foreground">
                  {agent.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Muted Attribution Footer */}
      <footer className="relative z-10 pt-10 text-center text-xs text-subtle-foreground">
        Developed by Aman Shrivastava · ARES Autonomous Research &amp; Evidence System
      </footer>
    </div>
  );
}
