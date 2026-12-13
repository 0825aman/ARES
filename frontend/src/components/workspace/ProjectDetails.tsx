'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, PanelRightClose } from 'lucide-react';
import { StatusBadge } from '@/components/projects/StatusBadge';
import { CategoryBadge } from '@/components/projects/CategoryBadge';
import { formatDate } from '@/lib/utils/format';
import type { Project } from '@/lib/types/project';

interface ProjectDetailsProps {
  project: Project;
  variant?: 'rail' | 'accordion';
  onCollapseRail?: () => void;
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-[13px]">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <div className="text-right min-w-0">{children}</div>
    </div>
  );
}

function DetailsBody({ project }: { project: Project }) {
  return (
    <div className="divide-y divide-border">
      <DetailRow label="State">
        <StatusBadge status={project.status} />
      </DetailRow>

      {project.category && (
        <DetailRow label="Domain">
          <CategoryBadge category={project.category} />
        </DetailRow>
      )}

      <DetailRow label="Created">
        <span className="font-mono text-xs text-foreground">
          {formatDate(project.created_at)}
        </span>
      </DetailRow>

      <DetailRow label="Updated">
        <span className="font-mono text-xs text-foreground">
          {formatDate(project.updated_at)}
        </span>
      </DetailRow>

      <div className="pt-3 space-y-1.5">
        <span className="block text-xs text-muted-foreground">Mission ID</span>
        <code className="block rounded-lg border border-border bg-surface-sunken px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground break-all select-all">
          {project.id}
        </code>
      </div>
    </div>
  );
}

export function ProjectDetails({
  project,
  variant = 'rail',
  onCollapseRail,
}: ProjectDetailsProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (variant === 'accordion') {
    return (
      <div className="rounded-xl border border-border bg-card">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-[13px] font-medium text-foreground">
              Mission details
            </span>
            <StatusBadge status={project.status} />
          </div>
          {mobileOpen ? (
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
        </button>

        {mobileOpen && (
          <div className="border-t border-border px-4 pb-4 pt-1">
            <DetailsBody project={project} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 lg:sticky lg:top-6 space-y-2">
      <div className="flex items-center justify-between pb-2 border-b border-border">
        <h2 className="text-[13px] font-medium text-foreground">
          Mission details
        </h2>
        {onCollapseRail && (
          <button
            type="button"
            onClick={onCollapseRail}
            aria-label="Hide mission details"
            title="Hide mission details"
            className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PanelRightClose className="h-4 w-4" />
          </button>
        )}
      </div>

      <DetailsBody project={project} />
    </div>
  );
}
