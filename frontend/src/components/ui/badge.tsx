import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils/cn"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs leading-4 font-medium transition-colors duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground",
        secondary:
          "border-border bg-surface-sunken text-muted-foreground",
        destructive:
          "border-status-failed/30 bg-status-failed/15 text-status-failed",
        outline:
          "border-border bg-transparent text-foreground",
      },
      tone: {
        neutral:
          "border-border bg-surface-sunken text-muted-foreground",
        primary:
          "border-primary/30 bg-primary-soft text-primary",
        "agent-planner":
          "border-agent-planner/30 bg-agent-planner/10 text-agent-planner",
        "agent-researcher":
          "border-agent-researcher/30 bg-agent-researcher/10 text-agent-researcher",
        "agent-supervisor":
          "border-agent-supervisor/30 bg-agent-supervisor/10 text-agent-supervisor",
        "agent-critic":
          "border-agent-critic/30 bg-agent-critic/10 text-agent-critic",
        "status-running":
          "border-status-running/30 bg-primary-soft text-status-running",
        "status-verified":
          "border-status-verified/30 bg-status-verified/15 text-status-verified",
        "status-paused":
          "border-status-paused/30 bg-status-paused/15 text-status-paused",
        "status-failed":
          "border-status-failed/30 bg-status-failed/15 text-status-failed",
        "status-neutral":
          "border-border bg-surface-sunken text-status-neutral",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean
}

function Badge({ className, variant, tone, dot = false, children, ...props }: BadgeProps) {
  return (
    <div
      className={cn(badgeVariants({ variant: tone ? undefined : variant, tone }), className)}
      {...props}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 rounded-full bg-current shrink-0"
          aria-hidden="true"
        />
      )}
      {children}
    </div>
  )
}

export { Badge, badgeVariants }
