import { PageHeader } from '@/components/layout/PageHeader';
import { WelcomeBanner } from '@/components/dashboard/WelcomeBanner';
import { DashboardClient } from '@/components/dashboard/DashboardClient';

export default function DashboardPage() {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title="Mission Control"
        description="Research overview and active swarm orchestration"
      />

      <div className="page-content">
        <div className="mx-auto max-w-[1160px] space-y-8">
          <WelcomeBanner />
          <DashboardClient />
        </div>
      </div>
    </div>
  );
}
