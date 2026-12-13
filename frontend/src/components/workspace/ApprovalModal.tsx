'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils/cn';
import { submitApprovalDecision } from '@/lib/api/runs';
import type { ApprovalRequest } from '@/lib/types/run';

interface ApprovalModalProps {
  open: boolean;
  approval: ApprovalRequest | null;
  projectId: string;
  runId: string;
  onClose: () => void;
  onResolved: (decision: string) => void;
  onSubmitOverride?: (decision: Decision, notes: string) => Promise<void>;
}

const CHECKPOINT_LABELS: Record<string, string> = {
  plan_approval: 'Research plan approval',
  critic_needs_attention: 'Critic review approval',
};

type Decision = 'approved' | 'rejected' | 'revision_requested';

export function ApprovalModal({
  open,
  approval,
  projectId,
  runId,
  onClose,
  onResolved,
  onSubmitOverride,
}: ApprovalModalProps) {
  const [decision, setDecision] = useState<Decision | null>(null);
  const [notes, setNotes] = useState('');
  const [notesError, setNotesError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!approval) return null;

  const label =
    CHECKPOINT_LABELS[approval.checkpoint_name] ??
    approval.checkpoint_name.replace(/_/g, ' ');
  const snapshot = (approval.context_snapshot ?? {}) as Record<string, unknown>;
  const researchPlan = snapshot.research_plan as
    | Record<string, unknown>
    | null
    | undefined;
  const criticDecision = snapshot.critic_decision as string | null | undefined;
  const researchQuestion = snapshot.research_question as string | null | undefined;

  async function handleSubmit() {
    if (!decision || !approval) return;
    if (decision === 'revision_requested' && !notes.trim()) {
      setNotesError('Please describe what should be revised before submitting.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setNotesError(null);

    try {
      if (onSubmitOverride) {
        await onSubmitOverride(decision, notes.trim());
      } else {
        await submitApprovalDecision(projectId, runId, approval.id, {
          decision,
          notes: notes.trim() || undefined,
        });
      }
      onResolved(decision);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to submit decision.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    if (submitting) return;
    setDecision(null);
    setNotes('');
    setNotesError(null);
    setSubmitError(null);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-3 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-[19px]">
            <AlertCircle className="h-5 w-5 text-status-paused shrink-0" />
            <span>{label}</span>
          </DialogTitle>
          <DialogDescription>
            Review the checkpoint context on the left and select how this research run
            should proceed.
          </DialogDescription>
        </DialogHeader>

        {/* Two-Pane Desktop Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 py-2">
          {/* Left Pane: Context Snapshot in Sunken Well */}
          <div className="md:col-span-7 rounded-xl border border-border bg-surface-sunken p-4 space-y-4 max-h-[55vh] overflow-y-auto">
            <p className="text-xs font-medium text-muted-foreground">
              Context snapshot
            </p>

            {researchQuestion && (
              <div className="space-y-1">
                <p className="text-xs text-subtle-foreground">Research question</p>
                <p dir="auto" className="text-sm font-medium text-foreground">
                  {researchQuestion}
                </p>
              </div>
            )}

            {criticDecision && (
              <div className="space-y-1">
                <p className="text-xs text-subtle-foreground">Critic decision</p>
                <Badge
                  tone={
                    criticDecision === 'mark_needs_attention' ||
                    criticDecision === 'needs_attention'
                      ? 'status-paused'
                      : 'status-neutral'
                  }
                >
                  {criticDecision.replace(/_/g, ' ')}
                </Badge>
              </div>
            )}

            {researchPlan && (
              <div className="space-y-2">
                <p className="text-xs text-subtle-foreground">Proposed plan</p>
                {Array.isArray(researchPlan.tasks) ? (
                  <div className="space-y-2">
                    {(researchPlan.tasks as unknown[]).map((task, i) => {
                      const t = task as Record<string, unknown>;
                      return (
                        <div
                          key={i}
                          className="rounded-lg border border-border bg-card px-3 py-2 text-xs space-y-0.5"
                        >
                          <p className="font-medium text-foreground">
                            {i + 1}. {String(t.title ?? t.name ?? t.objective ?? 'Task')}
                          </p>
                          {(t.description != null || t.search_query != null) && (
                            <p className="text-muted-foreground">
                              {String(t.description ?? t.search_query)}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <pre className="whitespace-pre-wrap rounded-lg border border-border bg-card p-3 font-mono text-xs text-foreground">
                    {JSON.stringify(researchPlan, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>

          {/* Right Pane: Decision Actions & Notes */}
          <div className="md:col-span-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Select action
                </p>
                <div
                  role="radiogroup"
                  aria-label="Approval decision"
                  className="space-y-2"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={decision === 'approved'}
                    onClick={() => {
                      setDecision('approved');
                      setNotesError(null);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      decision === 'approved'
                        ? 'border-primary bg-primary-soft text-primary font-medium'
                        : 'border-border bg-card text-foreground hover:border-border-strong',
                    )}
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <span className="block text-[13px] font-medium">
                        Approve
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        Continue execution as planned
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={decision === 'revision_requested'}
                    onClick={() => {
                      setDecision('revision_requested');
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      decision === 'revision_requested'
                        ? 'border-status-paused bg-status-paused-soft text-status-paused font-medium'
                        : 'border-border bg-card text-foreground hover:border-border-strong',
                    )}
                  >
                    <RotateCcw className="h-4 w-4 shrink-0 text-status-paused" />
                    <div>
                      <span className="block text-[13px] font-medium">
                        Request revision
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        Send feedback back to agents
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={decision === 'rejected'}
                    onClick={() => {
                      setDecision('rejected');
                      setNotesError(null);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      decision === 'rejected'
                        ? 'border-status-failed bg-status-failed-soft text-status-failed font-medium'
                        : 'border-border bg-card text-foreground hover:border-border-strong',
                    )}
                  >
                    <XCircle className="h-4 w-4 shrink-0 text-status-failed" />
                    <div>
                      <span className="block text-[13px] font-medium">
                        Reject
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        Stop run permanently
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="approval-notes" className="text-xs">
                  Notes{' '}
                  {decision === 'revision_requested' ? (
                    <span className="text-status-failed">*</span>
                  ) : (
                    <span className="text-subtle-foreground">(optional)</span>
                  )}
                </Label>
                <Textarea
                  id="approval-notes"
                  placeholder={
                    decision === 'revision_requested'
                      ? 'Describe what should be revised…'
                      : 'Add optional guidance or rationale…'
                  }
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    if (e.target.value.trim()) setNotesError(null);
                  }}
                  rows={3}
                  className={cn(
                    notesError && 'border-status-failed focus-visible:ring-status-failed',
                  )}
                />
                {notesError && (
                  <p className="text-xs text-status-failed" role="alert">
                    {notesError}
                  </p>
                )}
              </div>

              {decision === 'rejected' && (
                <div className="rounded-lg border border-status-failed/35 bg-status-failed-soft px-3 py-2 text-xs text-status-failed">
                  Rejecting permanently stops this run. It will be marked failed and
                  cannot be resumed.
                </div>
              )}

              {submitError && (
                <div className="rounded-lg border border-status-failed/35 bg-status-failed-soft px-3 py-2 text-xs text-status-failed">
                  {submitError}
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          {decision === 'rejected' ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleSubmit}
              disabled={submitting}
              className="border-status-failed/50 text-status-failed hover:bg-status-failed-soft hover:text-status-failed"
            >
              {submitting ? 'Submitting…' : 'Reject run'}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              onClick={handleSubmit}
              disabled={!decision || submitting}
            >
              {submitting
                ? 'Submitting…'
                : decision === 'approved'
                  ? 'Approve & continue'
                  : decision === 'revision_requested'
                    ? 'Request revision'
                    : 'Submit decision'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
