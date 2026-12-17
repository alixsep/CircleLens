"use client"

import { useAddPerson } from "@/components/graph/use-add-person"
import { useShortcut } from "@/components/shortcuts/use-shortcut"
import { toWorld } from "@/lib/graph/canvas/camera"
import { orbit } from "@/lib/graph/placement"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { InspectorView } from "@/store/use-workspace-store"

const NEW_PERSON_SPOT = { x: 0.5, y: 0.3, spread: 40 }

function getNewPersonSpot() {
  const { camera, nodes } = useGraphStore.getState()
  const viewport = { width: window.innerWidth, height: window.innerHeight }
  const { x, y, spread } = NEW_PERSON_SPOT
  const spot = toWorld(camera, viewport, { x: viewport.width * x, y: viewport.height * y })

  return orbit(spot, spread, nodes.length)
}

function togglePanel(view: InspectorView) {
  const { inspectorOpen, inspectorView, openView, setInspectorOpen } = useWorkspaceStore.getState()

  if (inspectorOpen && inspectorView === view) setInspectorOpen(false)
  else openView(view)
}

export function useAppShortcuts() {
  const addPerson = useAddPerson()

  useShortcut("newPerson", () => addPerson(getNewPersonSpot()))
  useShortcut("metSomeone", () => useWorkspaceStore.getState().setQuickAddOpen(true))
  useShortcut("analysis", () => togglePanel("analysis"))
  useShortcut("act", () => togglePanel("act"))
  useShortcut("history", () => togglePanel("history"))
  useShortcut("focus", () => togglePanel("focus"))
  useShortcut("rings", () => useWorkspaceStore.getState().toggleDisplay("rings"))
  useShortcut("tags", () => useWorkspaceStore.getState().toggleDisplay("tags"))
  useShortcut("undo", () => useGraphStore.getState().undo())
  useShortcut("redo", () => useGraphStore.getState().redo())
  useShortcut("shortcuts", () => {
    const { shortcutsOpen, setShortcutsOpen } = useWorkspaceStore.getState()
    setShortcutsOpen(!shortcutsOpen)
  })
}
