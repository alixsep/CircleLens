"use client"

import { useEffect, useRef } from "react"
import { useTranslations } from "next-intl"

import { ChevronDown, ChevronLeft } from "lucide-react"

import { ActPanel } from "@/components/act/act-panel"
import { AnalysisPanel } from "@/components/analysis/analysis-panel"
import { FocusPanel } from "@/components/focus/focus-panel"
import { HistoryPanel } from "@/components/history/history-panel"
import { QuickGuide } from "@/components/inspector/quick-guide"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import { EdgeEditor } from "./edge-editor"
import { NodeEditor } from "./node-editor"
import { PersonMenu } from "./person-menu"

import type { InspectorDock, InspectorView } from "@/store/use-workspace-store"
import type { ReactNode } from "react"

const CONTENT_ID = "circlelens-inspector-content"
const BAR_BUTTON_CLASS_NAME =
  "text-text-muted hover:text-text-main flex cursor-pointer items-center transition-colors"
const SIDE_DOCK_CLASS_NAME =
  "inspector:top-12 inspector:bottom-auto inspector:mx-0 inspector:h-auto inspector:w-100 inspector:translate-y-0 inspector:rounded-2xl inspector:shadow-[0_18px_60px_rgba(0,0,0,0.4)]"

const DOCK_CLASS_NAMES = {
  bottom: "",
  left: `${SIDE_DOCK_CLASS_NAME} inspector:right-auto inspector:left-3`,
  right: `${SIDE_DOCK_CLASS_NAME} inspector:left-auto inspector:right-3`,
} as const satisfies Record<InspectorDock, string>

const PANELS: Record<Exclude<InspectorView, "selection">, ReactNode> = {
  analysis: <AnalysisPanel />,
  act: <ActPanel />,
  history: <HistoryPanel />,
  focus: <FocusPanel />,
}

export function DockedInspector() {
  const actionsT = useTranslations("Actions")
  const navigationT = useTranslations("Navigation")
  const node = useGraphStore((state) => state.nodes.find(({ id }) => id === state.selectedNodeId))
  const edge = useGraphStore((state) => state.edges.find(({ id }) => id === state.selectedEdgeId))
  const edgeReturnNodeId = useGraphStore((state) => state.edgeReturnNodeId)
  const setSelection = useGraphStore((state) => state.setSelection)
  const isExpanded = useWorkspaceStore((state) => state.inspectorOpen)
  const view = useWorkspaceStore((state) => state.inspectorView)
  const dock = useWorkspaceStore((state) => state.inspectorDock)
  const setExpanded = useWorkspaceStore((state) => state.setInspectorOpen)
  const openView = useWorkspaceStore((state) => state.openView)
  const previous = useRef({ selection: null as string | null, view })
  const selection = node ? `node:${node.id}` : edge ? `edge:${edge.id}` : null
  const panelView = view === "selection" ? null : view
  const hasBackButton = panelView !== null || edge !== undefined
  const menuPerson = isExpanded && !panelView ? node : undefined

  useEffect(() => {
    if (view === "selection" && selection && selection !== previous.current.selection) {
      openView("selection")
    } else if (
      view === "selection" &&
      previous.current.view === "selection" &&
      !selection &&
      previous.current.selection
    ) {
      setExpanded(false)
    }

    previous.current = { selection, view }
  }, [openView, selection, setExpanded, view])

  const goBack = () => {
    if (panelView) {
      setSelection(null, null)
      openView("selection")
    } else if (edge) {
      setSelection(edgeReturnNodeId ?? edge.source, null)
    }
  }

  const title = panelView
    ? navigationT(panelView)
    : node
      ? node.label
      : navigationT(edge ? "edgeInspector" : "nothingSelected")

  return (
    <section
      className={cn(
        "bg-shade-1 max-w-max-inspector-width @container fixed inset-x-0 bottom-0 z-70 mx-auto flex h-[min(68dvh,340px)] w-[calc(100%-2rem)] flex-col overflow-hidden rounded-t-2xl shadow-[0_-18px_60px_rgba(0,0,0,0.4)] transition-[translate,max-height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        isExpanded ? "translate-y-0" : "translate-y-[calc(100%-3rem)]",
        DOCK_CLASS_NAMES[dock],
        dock !== "bottom" &&
          (isExpanded ? "inspector:max-h-[calc(100dvh-3.75rem)]" : "inspector:max-h-12"),
      )}
    >
      <div className="relative flex h-12 shrink-0 items-stretch">
        {hasBackButton && (
          <button
            type="button"
            aria-label={actionsT(panelView ? "backToGuide" : "backToPerson")}
            className={cn(
              BAR_BUTTON_CLASS_NAME,
              "w-12 shrink-0 justify-center rounded-tl-2xl rtl:rounded-tl-none rtl:rounded-tr-2xl",
            )}
            onClick={goBack}
          >
            <ChevronLeft className="size-4 rtl:rotate-180" />
          </button>
        )}
        <button
          type="button"
          aria-controls={CONTENT_ID}
          aria-expanded={isExpanded}
          data-testid="inspector-toggle"
          className={cn(
            BAR_BUTTON_CLASS_NAME,
            "min-w-0 flex-1 justify-between text-start",
            hasBackButton ? "ps-0" : "ps-5",
          )}
          onClick={() => setExpanded(!isExpanded)}
        >
          <h2
            className={cn(
              "text-text-main text-app-sm min-w-0 truncate font-semibold tracking-widest uppercase",
              menuPerson && "pe-10",
            )}
          >
            {title}
          </h2>
          <span className="flex w-12 items-center justify-center">
            <ChevronDown
              className={cn(
                "text-text-muted size-4 transition-transform duration-300",
                isExpanded && "rotate-180",
              )}
            />
          </span>
        </button>
        {menuPerson && (
          <div className="absolute inset-y-0 end-12 flex items-center">
            <PersonMenu person={menuPerson} />
          </div>
        )}
      </div>

      <div
        id={CONTENT_ID}
        data-testid="inspector-content"
        className={cn(
          "@inspector:overflow-y-hidden min-h-0 max-w-full flex-1 scrollbar-thin overflow-x-hidden overflow-y-auto overscroll-contain transition-opacity duration-200",
          isExpanded ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <div key={panelView ?? node?.id ?? edge?.id} className="animate-appear h-full p-2 pt-0">
          {panelView ? (
            PANELS[panelView]
          ) : node ? (
            <NodeEditor node={node} />
          ) : edge ? (
            <EdgeEditor edge={edge} />
          ) : (
            <QuickGuide />
          )}
        </div>
      </div>
    </section>
  )
}
