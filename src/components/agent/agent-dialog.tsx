"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { Copy, Download, ExternalLink } from "lucide-react"
import { toast } from "sonner"

import { AgentStatusDot } from "@/components/agent/agent-status-dot"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { IconButton } from "@/components/ui/icon-button"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { AGENT_CLIENT_NAMES, AGENT_CLIENTS, getAgentSetup } from "@/lib/agent/setup"
import { BASE_PATH } from "@/lib/base-path"
import { useAgentStore } from "@/store/use-agent-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { AgentClient } from "@/lib/agent/setup"
import type { ReactNode } from "react"

const actionClassName =
  "bg-shade-2 hover:bg-shade-3 text-text-main text-app-sm inline-flex h-9 items-center gap-2 self-start rounded-lg px-3 transition-colors"

function CopyBox({ value }: { value: string }) {
  const t = useTranslations("Agent")

  const copy = async () => {
    await navigator.clipboard.writeText(value)
    toast(t("copied"))
  }

  return (
    <div className="bg-shade-2 flex items-start gap-2 rounded-xl py-2 ps-3 pe-2" dir="ltr">
      <pre className="text-app-xs min-w-0 flex-1 py-1 font-mono leading-relaxed break-all whitespace-pre-wrap select-all">
        {value}
      </pre>
      <IconButton icon={Copy} label={t("copy")} iconClassName="size-3.5" onClick={copy} />
    </div>
  )
}

function ClientSetup({ client }: { client: AgentClient }) {
  const t = useTranslations("Agent")
  const setup = getAgentSetup(new URL(`${BASE_PATH}/`, location.origin).href)
  const installLink = (href: string, name: string) => ({
    hint: t("linkHint", { client: name }),
    action: (
      <a href={href} className={actionClassName}>
        <ExternalLink className="size-3.5" /> {t("addTo", { client: name })}
      </a>
    ),
  })
  const steps: Record<AgentClient, { hint: string; action: ReactNode }> = {
    claudeDesktop: {
      hint: t("bundleHint"),
      action: (
        <a href={setup.bundleUrl} download className={actionClassName}>
          <Download className="size-3.5" /> {t("download")}
        </a>
      ),
    },
    claudeCode: { hint: t("commandHint"), action: <CopyBox value={setup.command} /> },
    cursor: installLink(setup.cursorLink, AGENT_CLIENT_NAMES.cursor),
    vscode: installLink(setup.vscodeLink, AGENT_CLIENT_NAMES.vscode),
    other: { hint: t("configHint"), action: <CopyBox value={setup.config} /> },
  }

  return (
    <div className="mt-3 flex flex-col gap-2.5">
      <p className="text-text-muted text-app-sm leading-relaxed">{steps[client].hint}</p>
      {steps[client].action}
    </div>
  )
}

export function AgentDialog() {
  const t = useTranslations("Agent")
  const actionsT = useTranslations("Actions")
  const open = useWorkspaceStore((state) => state.agentOpen)
  const setOpen = useWorkspaceStore((state) => state.setAgentOpen)
  const allowed = useAgentStore((state) => state.allowed)
  const status = useAgentStore((state) => state.status)
  const setAllowed = useAgentStore((state) => state.setAllowed)
  const [client, setClient] = useState<AgentClient>("claudeDesktop")
  const clients = AGENT_CLIENTS.map((value) => ({
    value,
    label: value === "other" ? t("otherClient") : AGENT_CLIENT_NAMES[value],
  }))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent closeLabel={actionsT("close")} className="max-w-lg">
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>

        <label className="bg-shade-2 mt-4 flex cursor-pointer items-center gap-3 rounded-xl px-3.5 py-3">
          <Checkbox checked={allowed} onCheckedChange={(state) => setAllowed(state === true)} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-app-sm font-medium">{t("allowConnections")}</span>
            {allowed && (
              <span className="text-text-muted text-app-xs flex items-center gap-1.5">
                <AgentStatusDot status={status} />
                {t(`status.${status}`)}
              </span>
            )}
          </span>
        </label>

        <h3 className="text-text-muted text-app-xs mt-5 mb-2 font-medium">{t("setup")}</h3>
        <SegmentedControl
          label={t("setup")}
          options={clients}
          value={client}
          onChange={setClient}
        />
        <ClientSetup client={client} />

        <p className="text-text-muted text-app-xs mt-5 leading-relaxed">{t("tryIt")}</p>
      </DialogContent>
    </Dialog>
  )
}
