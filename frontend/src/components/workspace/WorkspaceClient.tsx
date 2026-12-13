'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  PanelRightOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProjectDetails } from './ProjectDetails';
import { ResearchPanel } from './ResearchPanel';
import { WorkspaceHeader } from './WorkspaceHeader';
import { ApiConnectionError } from '@/components/common/ApiConnectionError';
import { getProject } from '@/lib/api/projects';
import { ApiError } from '@/lib/api/client';
import type { Project, ProjectStatus } from '@/lib/types/project';

const DETAILS_RAIL_KEY = 'ares_workspace_details_open_v1';

interface WorkspaceClientProps {
  projectId: string;
}

export function WorkspaceClient({ projectId }: WorkspaceClientProps) {
  const [project, setProject] = useState<Project | null | 'loading' | 'not_found'>('loading');
  const [railOpen, setRailOpen] = useState(true);
  const [contextExpanded, setContextExpanded] = useState(false);

  const loadProject = () => {
    setProject('loading');
    getProject(projectId)
      .then(setProject)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          setProject('not_found');
        } else {
          setProject(null);
        }
      });
  };

  useEffect(() => {
    loadProject();
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DETAILS_RAIL_KEY);
      if (saved === 'false') setRailOpen(false);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const toggleRail = (next: boolean) => {
    setRailOpen(next);
    try {
      localStorage.setItem(DETAILS_RAIL_KEY, String(next));
    } catch {
      // Ignore storage failures
    }
  };

  const handleStatusUpdate = (nextStatus: ProjectStatus) => {
    setProject((prev) =>
      prev && typeof prev === 'object' ? { ...prev, status: nextStatus } : prev,
    );
  };

  if (project === 'loading') {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <PageHeader
          title="Mission workspace"
          breadcrumb={
            <>
              <Link href="/projects" className="hover:text-foreground transition-colors">
                Missions
              </Link>
              <span>/</span>
              <span className="font-mono text-subtle-foreground">#{projectId.slice(0, 8)}</span>
            </>
          }
        />
        <div className="page-content">
          <div className="mx-auto max-w-[1040px] space-y-5">
            <Skeleton className="h-9 w-3/4 rounded-lg" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (project === 'not_found') {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <PageHeader
          title="Mission not found"
          breadcrumb={
            <>
              <Link href="/projects" className="hover:text-foreground transition-colors">
                Missions
              </Link>
              <span>/</span>
              <span className="font-mono text-subtle-foreground">#{projectId.slice(0, 8)}</span>
            </>
          }
        />
        <div className="page-content flex items-center justify-center">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center space-y-4">
            <div className="space-y-1.5">
              <h2 className="font-serif text-[22px] leading-[30px] font-medium text-foreground">
                Mission not found
              </h2>
              <p className="text-sm text-muted-foreground">
                This research record does not exist or has been removed.
              </p>
            </div>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/projects">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to missions</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (project === null) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <PageHeader
          title="Mission workspace"
          breadcrumb={
            <>
              <Link href="/projects" className="hover:text-foreground transition-colors">
                Missions
              </Link>
              <span>/</span>
              <span className="font-mono text-subtle-foreground">#{projectId.slice(0, 8)}</span>
            </>
          }
        />
        <div className="page-content">
          <ApiConnectionError onRetry={loadProject} />
        </div>
      </div>
    );
  }

  const shortId = project.id ? project.id.slice(0, 8) : '00000000';

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title={project.title}
        breadcrumb={
          <>
            <Link
              href="/projects"
              className="hover:text-foreground transition-colors"
            >
              Missions
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-subtle-foreground">#{shortId}</span>
          </>
        }
      >
        {!railOpen && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => toggleRail(true)}
            className="hidden lg:inline-flex"
          >
            <PanelRightOpen className="h-3.5 w-3.5" />
            <span>Details</span>
          </Button>
        )}
      </PageHeader>

      <div className="page-content">
        <div className="mx-auto max-w-[1160px] flex flex-col lg:flex-row gap-8">
          {/* Primary Reading & Research Workspace */}
          <div className="flex-1 min-w-0">
            <div className="mx-auto max-w-[720px] space-y-6">
              {/* Mobile/Tablet Details Accordion (< lg) */}
              <div className="lg:hidden">
                <ProjectDetails project={project} variant="accordion" />
              </div>

              {/* Research Question H1 + Controls */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border pb-5">
                <h2
                  dir="auto"
                  className="font-serif text-[26px] leading-[34px] font-medium tracking-tight text-foreground"
                >
                  {project.research_question}
                </h2>
                <WorkspaceHeader
                  project={project}
                  onStatusChange={handleStatusUpdate}
                />
              </div>

              {/* Context & Constraints (Collapsible muted block) */}
              {project.description && (
                <div className="rounded-xl border border-border bg-surface-sunken/70">
                  <button
                    type="button"
                    onClick={() => setContextExpanded((v) => !v)}
                    aria-expanded={contextExpanded}
                    className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Context &amp; constraints</span>
                    {contextExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                  {contextExpanded && (
                    <div
                      dir="auto"
                      className="border-t border-border px-4 py-3 text-[14px] leading-[22px] text-muted-foreground whitespace-pre-wrap"
                    >
                      {project.description}
                    </div>
                  )}
                </div>
              )}

              {/* Research Orchestration Tabs & Content */}
              <ResearchPanel
                projectId={project.id}
                researchQuestion={project.research_question}
              />
            </div>
          </div>

          {/* Desktop Collapsible Sticky Details Rail (>= lg) */}
          {railOpen && (
            <aside className="hidden lg:block w-[280px] shrink-0">
              <ProjectDetails
                project={project}
                variant="rail"
                onCollapseRail={() => toggleRail(false)}
              />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
