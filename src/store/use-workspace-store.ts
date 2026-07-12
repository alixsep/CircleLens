import { create } from "zustand"

import { DEFAULT_ANALYSIS_WEIGHTS } from "@/lib/graph/analysis"

import type { AnalysisHighlight, AnalysisWeights } from "@/lib/graph/analysis"

export type InspectorView = "selection" | "analysis"

interface WorkspaceState {
  inspectorOpen: boolean
  inspectorView: InspectorView
  analysisWeights: AnalysisWeights
  analysisHighlight: AnalysisHighlight | null
  setInspectorOpen: (open: boolean) => void
  openSelection: () => void
  openGuide: () => void
  openAnalysis: () => void
  setAnalysisWeights: (weights: AnalysisWeights) => void
  setAnalysisHighlight: (highlight: AnalysisHighlight | null) => void
  resetWorkspace: () => void
}

/** Transient shell and analysis presentation state; never persisted with graph data. */
export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  inspectorOpen: false,
  inspectorView: "selection",
  analysisWeights: DEFAULT_ANALYSIS_WEIGHTS,
  analysisHighlight: null,
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  openSelection: () => set({ inspectorOpen: true, inspectorView: "selection" }),
  openGuide: () => set({ inspectorOpen: true, inspectorView: "selection" }),
  openAnalysis: () => set({ inspectorOpen: true, inspectorView: "analysis" }),
  setAnalysisWeights: (analysisWeights) => set({ analysisWeights }),
  setAnalysisHighlight: (analysisHighlight) => set({ analysisHighlight }),
  resetWorkspace: () =>
    set({
      inspectorOpen: false,
      inspectorView: "selection",
      analysisHighlight: null,
    }),
}))
