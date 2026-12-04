import { create } from "zustand"

import type { AnalysisHighlight } from "@/lib/graph/analysis"

export type InspectorView = "selection" | "analysis" | "act" | "history" | "focus"
export type InspectorDock = "bottom" | "left" | "right"

export const INSPECTOR_DOCKS = ["bottom", "left", "right"] as const satisfies InspectorDock[]

const DOCK_STORAGE_KEY = "circlelens_inspector_dock"

function readStoredDock() {
  try {
    return localStorage.getItem(DOCK_STORAGE_KEY)
  } catch {
    return null
  }
}

function storeDock(dock: InspectorDock) {
  try {
    localStorage.setItem(DOCK_STORAGE_KEY, dock)
  } catch {
    return
  }
}

interface WorkspaceState {
  inspectorOpen: boolean
  inspectorView: InspectorView
  inspectorDock: InspectorDock
  analysisHighlight: AnalysisHighlight | null
  setInspectorOpen: (open: boolean) => void
  setInspectorDock: (dock: InspectorDock) => void
  restoreInspectorDock: () => void
  openSelection: () => void
  openAnalysis: () => void
  openAct: () => void
  openHistory: () => void
  openFocus: () => void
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
    storeDock(inspectorDock)
  },
  restoreInspectorDock: () => {
    const stored = INSPECTOR_DOCKS.find((dock) => dock === readStoredDock())
    if (stored) set({ inspectorDock: stored })
  },
  openSelection: () => set({ inspectorOpen: true, inspectorView: "selection" }),
  openAnalysis: () => set({ inspectorOpen: true, inspectorView: "analysis" }),
  openAct: () => set({ inspectorOpen: true, inspectorView: "act" }),
  openHistory: () => set({ inspectorOpen: true, inspectorView: "history" }),
  openFocus: () => set({ inspectorOpen: true, inspectorView: "focus" }),
  setAnalysisHighlight: (analysisHighlight) => set({ analysisHighlight }),
  resetWorkspace: () =>
    set({
      inspectorOpen: false,
      inspectorView: "selection",
      analysisHighlight: null,
    }),
}))
