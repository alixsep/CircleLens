import { create } from "zustand"

import { readItem, writeItem } from "@/lib/storage"

import type { AnalysisHighlight } from "@/lib/graph/analysis"

export type InspectorView = "selection" | "analysis" | "act" | "history" | "focus"
export const INSPECTOR_DOCKS = ["bottom", "left", "right"] as const
export type InspectorDock = (typeof INSPECTOR_DOCKS)[number]

const DOCK_STORAGE_KEY = "circlelens_inspector_dock"

interface WorkspaceState {
  inspectorOpen: boolean
  inspectorView: InspectorView
  inspectorDock: InspectorDock
  analysisHighlight: AnalysisHighlight | null
  setInspectorOpen: (open: boolean) => void
  setInspectorDock: (dock: InspectorDock) => void
  restoreInspectorDock: () => void
  openView: (view: InspectorView) => void
  setAnalysisHighlight: (highlight: AnalysisHighlight | null) => void
  resetWorkspace: () => void
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  inspectorOpen: false,
  inspectorView: "selection",
  inspectorDock: "bottom",
  analysisHighlight: null,
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  setInspectorDock: (inspectorDock) => {
    set({ inspectorDock })
    writeItem(localStorage, DOCK_STORAGE_KEY, inspectorDock)
  },
  restoreInspectorDock: () => {
    const stored = readItem(localStorage, DOCK_STORAGE_KEY)
    const dock = INSPECTOR_DOCKS.find((candidate) => candidate === stored)
    if (dock) set({ inspectorDock: dock })
  },
  openView: (inspectorView) => set({ inspectorOpen: true, inspectorView }),
  setAnalysisHighlight: (analysisHighlight) => set({ analysisHighlight }),
  resetWorkspace: () =>
    set({ inspectorOpen: false, inspectorView: "selection", analysisHighlight: null }),
}))
