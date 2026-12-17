import { cn } from "@/lib/utils"

import type { AgentStatus } from "@/store/use-agent-store"

const DOT_CLASS_NAMES = {
  off: "bg-text-muted/40",
  standby: "bg-text-muted",
  waiting: "bg-text-muted animate-pulse",
  connected: "bg-success",
  blocked: "bg-warning",
  replaced: "bg-warning",
  outdated: "bg-warning",
} as const satisfies Record<AgentStatus, string>

export function AgentStatusDot({ status, className }: { status: AgentStatus; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("size-1.5 shrink-0 rounded-full", DOT_CLASS_NAMES[status], className)}
    />
  )
}
