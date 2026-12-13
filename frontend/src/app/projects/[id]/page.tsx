import { WorkspaceClient } from '@/components/workspace/WorkspaceClient';

interface WorkspacePageProps {
  params: { id: string };
}

export default function WorkspacePage({ params }: WorkspacePageProps) {
  return <WorkspaceClient projectId={params.id} />;
}
