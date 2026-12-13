import { cn } from "@/lib/utils/cn"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("ares-skeleton rounded-lg bg-surface-sunken", className)}
      {...props}
    />
  )
}

export { Skeleton }
