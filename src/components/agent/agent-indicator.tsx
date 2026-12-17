"use client"

import { useTranslations } from "next-intl"

import { Bot } from "lucide-react"

import { AgentStatusDot } from "@/components/agent/agent-status-dot"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useAgentStore } from "@/store/use-agent-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

export function AgentIndicator({ className }: { className: string }) {
  const t = useTranslations("Agent")
  const allowed = useAgentStore((state) => state.allowed)
  const status = useAgentStore((state) => state.status)
  const setAgentOpen = useWorkspaceStore((state) => state.setAgentOpen)
  if (!allowed) return null

  const label = t(`status.${status}`)

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(className, "relative shrink-0")}
          onClick={() => setAgentOpen(true)}
        >
          <Bot className="size-3.5" />
          <AgentStatusDot status={status} className="ring-shade-1 absolute end-1.5 top-1 ring-2" />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
