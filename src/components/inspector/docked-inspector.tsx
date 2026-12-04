"use client"

import { useEffect, useRef } from "react"
import { useTranslations } from "next-intl"

import { ChevronDown, ChevronLeft } from "lucide-react"

import { ActPanel } from "@/components/act/act-panel"
import { AnalysisPanel } from "@/components/analysis/analysis-panel"
import { FocusPanel } from "@/components/focus/focus-panel"
import { HistoryPanel } from "@/components/history/history-panel"
import {
  InspectorBar,
  InspectorBarButton,
  InspectorContent,
} from "@/components/inspector/inspector-shell"
import { QuickGuide } from "@/components/inspector/quick-guide"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import { EdgeEditor } from "./edge-editor"
import { NodeEditor } from "./node-editor"

import type { InspectorDock } from "@/store/use-workspace-store"

const INSPECTOR_CONTENT_ID = "circlelens-inspector-content"
const SIDE_DOCK_CLASS_NAME =
  "inspector:top-12 inspector:bottom-auto inspector:mx-0 inspector:h-auto inspector:w-100 inspector:translate-y-0 inspector:rounded-2xl inspector:shadow-[0_18px_60px_rgba(0,0,0,0.4)]"
const SIDE_EXPANDED_CLASS_NAME = "inspector:max-h-[calc(100dvh-3.75rem)]"
const SIDE_COLLAPSED_CLASS_NAME = "inspector:max-h-12"

const DOCK_CLASS_NAMES = {
  bottom: "",
  left: `${SIDE_DOCK_CLASS_NAME} inspector:right-auto inspector:left-3`,
  right: `${SIDE_DOCK_CLASS_NAME} inspector:left-auto inspector:right-3`,
} as const satisfies Record<InspectorDock, string>

export function DockedInspector() {
  const actionsT = useTranslations("Actions")
  const navigationT = useTranslations("Navigation")
  const nodes = useGraphStore((state) => state.nodes)
  const edges = useGraphStore((state) => state.edges)
  const selectedNodeId = useGraphStore((state) => state.selectedNodeId)
  const selectedEdgeId = useGraphStore((state) => state.selectedEdgeId)
  const edgeReturnNodeId = useGraphStore((state) => state.edgeReturnNodeId)
  const isExpanded = useWorkspaceStore((state) => state.inspectorOpen)
  const view = useWorkspaceStore((state) => state.inspectorView)
  const dock = useWorkspaceStore((state) => state.inspectorDock)
  const setExpanded = useWorkspaceStore((state) => state.setInspectorOpen)
  const openSelection = useWorkspaceStore((state) => state.openSelection)
  const setHighlight = useWorkspaceStore((state) => state.setAnalysisHighlight)
  const previousSelectionRef = useRef<string | null>(null)
  const previousViewRef = useRef(view)

  const activeNode = nodes.find((node) => node.id === selectedNodeId)
  const activeEdge = edges.find((edge) => edge.id === selectedEdgeId)
  const selectionKey = selectedNodeId
    ? `node:${selectedNodeId}`
    : selectedEdgeId
      ? `edge:${selectedEdgeId}`
      : null
  const store = useGraphStore.getState()
  const fallbackNodeId = activeEdge
    ? (nodes.find((node) => node.id === activeEdge.source || node.id === activeEdge.target)?.id ??
      null)
    : null
  const returnNodeId =
    edgeReturnNodeId && nodes.some((node) => node.id === edgeReturnNodeId)
      ? edgeReturnNodeId
      : fallbackNodeId

  useEffect(() => {
    if (selectionKey && selectionKey !== previousSelectionRef.current && view === "selection") {
      openSelection()
    } else if (
      !selectionKey &&
      previousSelectionRef.current &&
      view === "selection" &&
      previousViewRef.current === "selection"
    ) {
      setExpanded(false)
    }

    previousSelectionRef.current = selectionKey
    previousViewRef.current = view
  }, [openSelection, selectionKey, setExpanded, view])

  const isPanelView = view !== "selection"
  const title = isPanelView
    ? navigationT(view)
    : activeNode
      ? activeNode.label
      : activeEdge
        ? navigationT("edgeInspector")
        : navigationT("nothingSelected")

  const hasBackButton = isPanelView || Boolean(activeEdge && returnNodeId)

  const handleBack = () => {
    if (isPanelView) {
      setHighlight(null)
      store.setSelection(null, null)
      openSelection()
      return
    }

    if (returnNodeId) store.setSelection(returnNodeId, null)
  }

  return (
    <section
      className={cn(
        "bg-shade-1 max-w-max-inspector-width @container fixed inset-x-0 bottom-0 z-70 mx-auto flex h-[min(68dvh,340px)] w-[calc(100%-2rem)] flex-col overflow-hidden rounded-t-2xl shadow-[0_-18px_60px_rgba(0,0,0,0.4)] transition-[translate,max-height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        isExpanded ? "translate-y-0" : "translate-y-[calc(100%-3rem)]",
        DOCK_CLASS_NAMES[dock],
        dock !== "bottom" && (isExpanded ? SIDE_EXPANDED_CLASS_NAME : SIDE_COLLAPSED_CLASS_NAME),
      )}
    >
      <InspectorBar>
        {hasBackButton ? (
          <InspectorBarButton
            type="button"
            aria-label={isPanelView ? actionsT("backToGuide") : actionsT("backToNode")}
            data-testid={isPanelView ? `${view}-back-button` : undefined}
            className="w-12 shrink-0 justify-center rounded-tl-2xl rtl:rounded-tl-none rtl:rounded-tr-2xl"
            onClick={handleBack}
          >
            <ChevronLeft className="size-4 rtl:rotate-180" />
          </InspectorBarButton>
        ) : null}
        <InspectorBarButton
          type="button"
          aria-controls={INSPECTOR_CONTENT_ID}
          aria-expanded={isExpanded}
          data-testid="inspector-toggle"
          className={cn(
            "min-w-0 flex-1 justify-between text-start",
            hasBackButton ? "ps-0" : "ps-5",
          )}
          onClick={() => setExpanded(!isExpanded)}
        >
          <span className="flex min-w-0 items-center gap-2">
            <h2 className="text-text-main text-app-sm truncate font-semibold tracking-widest uppercase">
              {title}
            </h2>
          </span>
          <span className="flex w-12 items-center justify-center">
            <ChevronDown
              className={`text-text-muted size-4 transition-transform duration-300 ${isExpanded ? "rotate-180" : "rotate-0"}`}
            />
          </span>
        </InspectorBarButton>
      </InspectorBar>

      <InspectorContent
        id={INSPECTOR_CONTENT_ID}
        data-testid="inspector-content"
        isExpanded={isExpanded}
      >
        {view === "analysis" ? (
          <AnalysisPanel />
        ) : view === "act" ? (
          <ActPanel />
        ) : view === "history" ? (
          <HistoryPanel />
        ) : view === "focus" ? (
          <FocusPanel />
        ) : activeNode && !activeEdge ? (
          <NodeEditor node={activeNode} store={store} />
        ) : activeEdge ? (
          <EdgeEditor edge={activeEdge} store={store} />
        ) : (
          <QuickGuide />
        )}
      </InspectorContent>
    </section>
  )
}
