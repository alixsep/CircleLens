"use client"

import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { useGraphStore } from "@/store/use-graph-store"

import type { AgentUi } from "@/components/agent/run-tool"
import type { Touched } from "@/lib/agent/lookup"

const APPROVAL_MS = 60_000

const names = ({ person, other }: Touched) => ({ person: person.name, other: other?.name ?? "" })

export function useAgentUi(): AgentUi {
  const t = useTranslations("Agent")
  const actT = useTranslations("Act")
  const analysisT = useTranslations("Analysis")
  const actionsT = useTranslations("Actions")

  return {
    phrases: {
      move: ({ kind, person, partner, facts, aim }) => ({
        title: actT(`titles.${kind}`, { person, partner }),
        why: facts
          .map((fact) => actT(`facts.${fact.key}`, "value" in fact ? { value: fact.value } : {}))
          .join(" · "),
        advice: aim
          ? actT(`aims.${aim}`, { person, partner })
          : actT(`hints.${kind}`, { person, partner }),
      }),
      finding: ({ message, values }) => analysisT(`lenses.${message}`, values),
    },

    approve: (name, touched) =>
      new Promise((resolve) => {
        toast(t(`ask.${name}`, names(touched)), {
          duration: APPROVAL_MS,
          action: { label: t("allow"), onClick: () => resolve(true) },
          cancel: { label: t("deny"), onClick: () => resolve(false) },
          onDismiss: () => resolve(false),
          onAutoClose: () => resolve(false),
        })
      }),

    report: (name, touched, checkpoint) =>
      toast(
        t(`done.${name}`, names(touched)),
        checkpoint
          ? {
              action: {
                label: actionsT("undo"),
                onClick: () => useGraphStore.getState().undoTo(checkpoint),
              },
            }
          : undefined,
      ),
  }
}
