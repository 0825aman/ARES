import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils/cn';

interface CategoryBadgeProps {
  category: string | null;
  className?: string;
}

export function CategoryBadge({ category, className }: CategoryBadgeProps) {
  if (!category) return null;
  return (
    <Badge
      tone="neutral"
      className={cn('bg-surface-sunken text-muted-foreground', className)}
    >
      {category}
    </Badge>
  );
}

