import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProjectForm } from '@/components/projects/ProjectForm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function NewMissionFormFallback() {
  return (
    <Card className="p-6 sm:p-8 space-y-6">
      <div className="space-y-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </Card>
  );
}

export default function NewProjectPage() {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title="New mission"
        breadcrumb={
          <>
            <Link
              href="/projects"
              className="hover:text-foreground transition-colors"
            >
              Missions
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-subtle-foreground" />
            <span className="text-foreground font-medium">New mission</span>
          </>
        }
      >
        <Link href="/projects">
          <Button variant="secondary" size="sm" className="gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to missions
          </Button>
        </Link>
      </PageHeader>

      <div className="page-content">
        <div className="mx-auto max-w-[640px] space-y-5 pb-8">
          <div className="space-y-1.5 text-center">
            <h2 className="font-serif text-[26px] sm:text-[30px] font-medium leading-[1.2] tracking-[-0.015em] text-foreground">
              Frame your investigation
            </h2>
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              Define the research question, verification scope, and output language before dispatching a run.
            </p>
          </div>

          <Suspense fallback={<NewMissionFormFallback />}>
            <ProjectForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
