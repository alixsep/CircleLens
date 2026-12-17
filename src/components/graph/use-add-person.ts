"use client"

import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { Point } from "@/lib/graph/canvas/camera"

export const PERSON_NAME_ID = "person-name"

export function useAddPerson() {
  const graphT = useTranslations("Graph")
  const notificationsT = useTranslations("Notifications")

  return (point: Point) => {
    useGraphStore.getState().addNode(graphT("newPerson"), point)
    useWorkspaceStore.getState().openView("selection")
    toast(notificationsT("personAdded"))
    requestAnimationFrame(() =>
      document.querySelector<HTMLInputElement>(`#${PERSON_NAME_ID}`)?.select(),
    )
  }
}
