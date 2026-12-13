'use client';

import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ApprovalRequest } from '@/lib/types/run';

interface ApprovalBannerProps {
  approval: ApprovalRequest;
  onOpenModal: () => void;
}

const CHECKPOINT_LABELS: Record<string, string> = {
  plan_approval: 'Research plan checkpoint',
  critic_needs_attention: 'Critic review checkpoint',
};

export function ApprovalBanner({ approval, onOpenModal }: ApprovalBannerProps) {
  const label =
    CHECKPOINT_LABELS[approval.checkpoint_name] ??
    approval.checkpoint_name.replace(/_/g, ' ');

  return (
    <div
      role="status"
      className="sticky top-0 z-10 mb-4 flex items-center justify-between gap-3 rounded-xl border border-status-paused/40 bg-status-paused-soft px-4 py-3 backdrop-blur-md"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <AlertTriangle className="h-4 w-4 shrink-0 text-status-paused" />
        <p className="text-[13px] leading-[19px] text-foreground truncate">
          <span className="font-medium text-status-paused">
            Approval required:
          </span>{' '}
          {label} is waiting for your decision to continue.
        </p>
      </div>

      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={onOpenModal}
        className="shrink-0 border-status-paused/40 hover:border-status-paused"
      >
        Review
      </Button>
    </div>
  );
}
