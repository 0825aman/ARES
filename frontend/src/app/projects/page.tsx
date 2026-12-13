import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProjectsClient } from '@/components/projects/ProjectsClient';

export default function ProjectsPage() {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title="Missions"
        description="Research investigations, hypotheses, and synthesized evidence artifacts"
      >
        <Button asChild variant="primary" size="sm">
          <Link href="/projects/new">
            <Plus className="h-4 w-4" />
            <span>New mission</span>
          </Link>
        </Button>
      </PageHeader>

      <div className="page-content">
        <div className="max-w-6xl">
          <ProjectsClient />
        </div>
      </div>
    </div>
  );
}
