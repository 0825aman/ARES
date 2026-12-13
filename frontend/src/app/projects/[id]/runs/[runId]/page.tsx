import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/PageHeader';
import { ResearchReportView } from '@/components/workspace/ResearchReportView';
import { ExportPanel } from '@/components/workspace/ExportPanel';
import { getProject } from '@/lib/api/projects';
import { getCitations, getReport } from '@/lib/api/runs';
import { ApiError } from '@/lib/api/client';

export const dynamic = 'force-dynamic';

interface RunReportPageProps {
  params: { id: string; runId: string };
}

export default async function RunReportPage({ params }: RunReportPageProps) {
  let report;
  try {
    report = await getReport(params.id, params.runId);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <PageHeader
          title="Research report"
          breadcrumb={
            <>
              <Link href="/projects" className="hover:text-foreground transition-colors">
                Missions
              </Link>
              <span>/</span>
              <Link
                href={`/projects/${params.id}`}
                className="font-mono hover:text-foreground transition-colors"
              >
                #{params.id.slice(0, 8)}
              </Link>
              <span>/</span>
              <span className="font-mono text-subtle-foreground">
                #{params.runId.slice(0, 8)}
              </span>
            </>
          }
        >
          <Button variant="secondary" size="sm" asChild>
            <Link href={`/projects/${params.id}`}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to mission</span>
            </Link>
          </Button>
        </PageHeader>
        <div className="page-content">
          <div className="mx-auto max-w-[720px] rounded-xl border border-status-failed/35 bg-status-failed-soft px-4 py-3 text-sm text-status-failed">
            Cannot reach the backend API. Ensure the server is running and try again.
          </div>
        </div>
      </div>
    );
  }

  const [projectRes, citationsRes] = await Promise.allSettled([
    getProject(params.id),
    getCitations(params.id, params.runId),
  ]);

  const projectTitle =
    projectRes.status === 'fulfilled'
      ? projectRes.value.title
      : `#${params.id.slice(0, 8)}`;
  const citations =
    citationsRes.status === 'fulfilled' ? citationsRes.value.citations : [];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title="Research report"
        breadcrumb={
          <>
            <Link href="/projects" className="hover:text-foreground transition-colors">
              Missions
            </Link>
            <span>/</span>
            <Link
              href={`/projects/${params.id}`}
              className="hover:text-foreground transition-colors truncate max-w-[180px]"
            >
              {projectTitle}
            </Link>
            <span>/</span>
            <span className="font-mono text-subtle-foreground">
              Run #{params.runId.slice(0, 8)}
            </span>
          </>
        }
      >
        <Button variant="secondary" size="sm" asChild>
          <Link href={`/projects/${params.id}`}>
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to mission</span>
          </Link>
        </Button>
      </PageHeader>

      <div className="page-content">
        <div className="mx-auto max-w-[720px] space-y-6">
          <h2
            dir="auto"
            className="font-serif text-[26px] leading-[34px] font-medium tracking-tight text-foreground border-b border-border pb-5"
          >
            {report.research_question}
          </h2>

          <ResearchReportView
            report={report}
            citations={citations}
            headerActions={
              <ExportPanel
                projectId={params.id}
                runId={params.runId}
                reportId={report.id}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}
