import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { StatusBadge } from '@/components/projects/StatusBadge';
import { CategoryBadge } from '@/components/projects/CategoryBadge';
import { formatRelativeDate } from '@/lib/utils/format';
import type { ProjectBrief } from '@/lib/types/project';

interface RecentProjectsProps {
  projects: ProjectBrief[];
}

export function RecentProjects({ projects }: RecentProjectsProps) {
  return (
    <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
      {projects.map((project) => {
        const shortId = project.id ? project.id.slice(0, 8) : '00000000';
        return (
          <Link
            key={project.id}
            href={`/projects/${project.id}`}
            className="group flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <div className="min-w-0 flex-1 flex items-center gap-3">
              <span className="font-mono text-xs text-subtle-foreground shrink-0">
                #{shortId}
              </span>
              <span className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                {project.title}
              </span>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              {project.category && <CategoryBadge category={project.category} />}
              <StatusBadge status={project.status} />
              <span className="font-mono text-xs text-subtle-foreground min-w-[76px] sm:text-right">
                {formatRelativeDate(project.created_at)}
              </span>
              <ArrowRight className="hidden sm:block h-3.5 w-3.5 text-subtle-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
