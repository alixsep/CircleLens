import { z } from "zod"
import { create } from "zustand"

import { readItem, writeItem } from "@/lib/storage"

import type { AnalysisHighlight } from "@/lib/graph/analysis"
import type { Point } from "@/lib/graph/canvas/camera"

export type InspectorView = "selection" | "analysis" | "act" | "history" | "focus"
export const INSPECTOR_DOCKS = ["bottom", "left", "right"] as const
export type InspectorDock = (typeof INSPECTOR_DOCKS)[number]

const DOCK_STORAGE_KEY = "circlelens_inspector_dock"
const DISPLAY_STORAGE_KEY = "circlelens_display"
const LEGEND_STORAGE_KEY = "circlelens_legend_offset"
const DisplaySchema = z.object({ rings: z.boolean(), tags: z.boolean() })
const OffsetSchema = z.object({ x: z.number(), y: z.number() })
export type Display = z.infer<typeof DisplaySchema>

function readStored<T>(key: string, schema: z.ZodType<T>) {
  try {
    return schema.parse(JSON.parse(readItem(localStorage, key) ?? ""))
  } catch {
    return null
  }
}

interface WorkspaceState {
  inspectorOpen: boolean
  inspectorView: InspectorView
  inspectorDock: InspectorDock
  display: Display
  legendOffset: Point
  analysisHighlight: AnalysisHighlight | null
  tagFilter: string | null
  quickAddOpen: boolean
  shortcutsOpen: boolean
  agentOpen: boolean
  setInspectorOpen: (open: boolean) => void
  setInspectorDock: (dock: InspectorDock) => void
  toggleDisplay: (key: keyof Display) => void
  setLegendOffset: (offset: Point) => void
  restorePreferences: () => void
  openView: (view: InspectorView) => void
  setAnalysisHighlight: (highlight: AnalysisHighlight | null) => void
  setTagFilter: (tagId: string | null) => void
  setQuickAddOpen: (open: boolean) => void
  setShortcutsOpen: (open: boolean) => void
  setAgentOpen: (open: boolean) => void
  resetWorkspace: () => void
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  inspectorOpen: false,
  inspectorView: "selection",
  inspectorDock: "bottom",
  display: { rings: true, tags: true },
  legendOffset: { x: 0, y: 0 },
  analysisHighlight: null,
  tagFilter: null,
  quickAddOpen: false,
  shortcutsOpen: false,
  agentOpen: false,
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  setInspectorDock: (inspectorDock) => {
    set({ inspectorDock })
    writeItem(localStorage, DOCK_STORAGE_KEY, inspectorDock)
  },
  toggleDisplay: (key) =>
    set((state) => {
      const display = { ...state.display, [key]: !state.display[key] }
      writeItem(localStorage, DISPLAY_STORAGE_KEY, JSON.stringify(display))

      return { display, tagFilter: display.tags ? state.tagFilter : null }
    }),
  setLegendOffset: (legendOffset) => {
    set({ legendOffset })
    writeItem(localStorage, LEGEND_STORAGE_KEY, JSON.stringify(legendOffset))
  },
  restorePreferences: () => {
    const stored = readItem(localStorage, DOCK_STORAGE_KEY)
    const dock = INSPECTOR_DOCKS.find((candidate) => candidate === stored)
    const display = readStored(DISPLAY_STORAGE_KEY, DisplaySchema)
    const legendOffset = readStored(LEGEND_STORAGE_KEY, OffsetSchema)
    set({
      ...(dock && { inspectorDock: dock }),
      ...(display && { display }),
      ...(legendOffset && { legendOffset }),
    })
  },
  openView: (inspectorView) => set({ inspectorOpen: true, inspectorView }),
  setAnalysisHighlight: (analysisHighlight) => set({ analysisHighlight }),
  setTagFilter: (tagFilter) => set({ tagFilter }),
  setQuickAddOpen: (quickAddOpen) => set({ quickAddOpen }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setAgentOpen: (agentOpen) => set({ agentOpen }),
  resetWorkspace: () =>
    set({
      inspectorOpen: false,
      inspectorView: "selection",
      analysisHighlight: null,
      tagFilter: null,
      quickAddOpen: false,
      shortcutsOpen: false,
      agentOpen: false,
    }),
}))
