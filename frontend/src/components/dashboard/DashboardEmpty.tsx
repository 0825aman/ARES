import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function DashboardEmpty() {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-border bg-card px-6 py-14 text-center space-y-4">
      <div className="space-y-1.5">
        <h2 className="font-serif text-[26px] leading-[34px] font-medium tracking-tight text-foreground">
          No research missions yet
        </h2>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
          Start your first autonomous investigation to synthesize verified reports and citations.
        </p>
      </div>

      <div>
        <Button variant="primary" size="md" asChild>
          <Link href="/projects/new">
            <Plus className="h-4 w-4" />
            <span>New mission</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
