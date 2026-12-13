import Link from 'next/link';
import { ArrowLeft, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="page-content flex items-center justify-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center space-y-5">
        <div className="space-y-2">
          <p className="font-mono text-xs text-subtle-foreground">404</p>
          <h1 className="font-serif text-[28px] leading-[36px] font-medium tracking-tight text-foreground">
            Page not found
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The requested mission, run, or route does not exist or has been removed.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Button variant="primary" size="sm" asChild>
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Mission Control</span>
            </Link>
          </Button>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/projects">
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Browse missions</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
