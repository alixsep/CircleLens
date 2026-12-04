import { NextIntlClientProvider } from "next-intl"

import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { EdgeEditor } from "@/components/inspector/edge-editor"
import messages from "@/i18n/messages/en.json"
import faMessages from "@/i18n/messages/fa.json"
import { createInitialPlan } from "@/lib/graph/plan"
import { DEFAULT_CAMERA } from "@/lib/graph/structure"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"
import type { GraphState } from "@/store/use-graph-store"

const edge = {
  id: "e1",
  source: "n1",
  target: "n2",
  type: 4,
  leverage: { sourceToTarget: -2, targetToSource: 2 },
} satisfies GraphEdge

const nodes: GraphRuntimeNode[] = [
  {
    id: "n1",
    label: "Source",
    W: 0,
    S: 0,
    R: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  },
  {
    id: "n2",
    label: "Return",
    W: 0,
    S: 0,
    R: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  },
]

function createStore(edgeReturnNodeId: string | null): GraphState {
  return {
    nodeIdCounter: 3,
    nodes,
    edges: [edge],
    plan: createInitialPlan(),
    camera: DEFAULT_CAMERA,
    cameraTarget: null,
    selectedNodeId: null,
    selectedEdgeId: edge.id,
    edgeReturnNodeId,
    draggedNodeId: null,
    connectingMode: false,
    graphDirty: false,
    graphPersisted: false,
    persistenceIssue: null,
    autoSavePaused: false,
    past: [],
    future: [],
    undo: vi.fn(),
    redo: vi.fn(),
    loadGraph: vi.fn(),
    reloadSavedGraph: vi.fn(),
    saveGraph: vi.fn(),
    saveGraphIfDirty: vi.fn(),
    importGraph: vi.fn(),
    replaceGraph: vi.fn(),
    clearPersistenceIssue: vi.fn(),
    setCamera: vi.fn(),
    setSelection: vi.fn(),
    glideCameraTo: vi.fn(),
    advanceCamera: vi.fn(),
    revealNode: vi.fn(),
    setDraggedNode: vi.fn(),
    setConnectingMode: vi.fn(),
    addNode: vi.fn(),
    updateNode: vi.fn(),
    deleteNode: vi.fn(),
    addEdge: vi.fn(),
    updateEdge: vi.fn(),
    updateEdgeLeverage: vi.fn(),
    deleteEdge: vi.fn(),
    syncPlan: vi.fn(),
    setMovesPerWeek: vi.fn(),
    setPlanWeights: vi.fn(),
    setFocus: vi.fn(),
    completeMove: vi.fn(),
    undoMove: vi.fn(),
    skipMove: vi.fn(),
    logContact: vi.fn(),
    reviseContact: vi.fn(),
    forgetContact: vi.fn(),
  }
}

describe("EdgeEditor", () => {
  it("shows independent directional leverage controls and descriptions", () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <EdgeEditor edge={edge} store={createStore("n1")} />
      </NextIntlClientProvider>,
    )

    expect(screen.getByRole("slider", { name: "How Source feels about Return" })).toHaveAttribute(
      "aria-valuenow",
      "-2",
    )
    expect(screen.getByText("Source feels very negatively toward Return.")).toBeVisible()
    expect(screen.getByRole("slider", { name: "How Return feels about Source" })).toHaveAttribute(
      "aria-valuenow",
      "2",
    )
    expect(screen.getByText("Return likes Source very much.")).toBeVisible()

    const strengthSection = screen.getByRole("slider", { name: "Strength" }).closest("section")
    expect(strengthSection).toContainElement(screen.getByRole("button", { name: "Delete" }))
    expect(screen.getByRole("slider", { name: "Strength" }).closest("div.grid")).toHaveClass(
      "@inspector:grid-cols-2",
    )
  })

  it("provides localized RTL leverage labels", () => {
    render(
      <NextIntlClientProvider locale="fa" messages={faMessages}>
        <div dir="rtl">
          <EdgeEditor edge={edge} store={createStore("n1")} />
        </div>
      </NextIntlClientProvider>,
    )

    expect(screen.getByRole("slider", { name: "حسی که Source به Return دارد" })).toBeVisible()
  })
})
