import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { CategoryBadge } from './CategoryBadge';
import { StatusBadge } from './StatusBadge';
import type { Project } from '@/lib/types/project';
import { formatRelativeDate } from '@/lib/utils/format';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const shortId = project.id.slice(0, 8);
  const timestamp = project.updated_at || project.created_at;

  return (
    <Link
      href={`/projects/${project.id}`}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Card
        interactive
        className="flex h-full flex-col justify-between p-5"
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[15.5px] font-medium leading-[22px] tracking-tight text-foreground line-clamp-2 transition-colors duration-150 group-hover:text-primary">
              {project.title}
            </h3>
            <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-subtle-foreground opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground group-hover:opacity-100" />
          </div>

          <p className="text-[13.5px] leading-[20px] text-muted-foreground line-clamp-2">
            {project.research_question || 'No research question recorded yet.'}
          </p>
        </div>

        <div className="mt-5 space-y-3 pt-3.5 border-t border-border/70">
          <div className="flex flex-wrap items-center gap-1.5">
            <CategoryBadge category={project.category} />
            <StatusBadge status={project.status} />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span
              className="font-mono text-[11px] tabular-nums text-subtle-foreground"
              title={`Mission ID ${project.id}`}
            >
              #{shortId}
            </span>
            <span>Updated {formatRelativeDate(timestamp)}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
