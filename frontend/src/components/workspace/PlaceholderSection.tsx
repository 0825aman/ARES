import { Badge } from '@/components/ui/badge';
import { type LucideIcon } from 'lucide-react';

interface PlaceholderSectionProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function PlaceholderSection({
  icon: Icon,
  title,
  description,
}: PlaceholderSectionProps) {
  return (
    <div className="rounded-xl border border-dashed border-border-strong bg-card p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-sunken shrink-0">
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground">{title}</span>
            <Badge tone="neutral">Preview</Badge>
          </div>
          <p className="text-xs leading-[18px] text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
