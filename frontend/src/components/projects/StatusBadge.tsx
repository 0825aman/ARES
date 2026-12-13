import { Archive, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ProjectStatus } from '@/lib/types/project';
import { cn } from '@/lib/utils/cn';

const STATUS_CONFIG: Record<
  ProjectStatus,
  {
    label: string;
    tone: 'status-neutral' | 'status-running' | 'status-verified';
    icon?: React.ComponentType<{ className?: string }>;
    dot?: boolean;
  }
> = {
  not_started: {
    label: 'Queued',
    tone: 'status-neutral',
    dot: true,
  },
  in_progress: {
    label: 'Running',
    tone: 'status-running',
    dot: true,
  },
  completed: {
    label: 'Completed',
    tone: 'status-verified',
    icon: CheckCircle2,
  },
  archived: {
    label: 'Archived',
    tone: 'status-neutral',
    icon: Archive,
  },
};

interface StatusBadgeProps {
  status: ProjectStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.not_started;
  const Icon = config.icon;

  return (
    <Badge
      tone={config.tone}
      dot={config.dot}
      className={cn('gap-1.5', className)}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" />}
      <span>{config.label}</span>
    </Badge>
  );
}
