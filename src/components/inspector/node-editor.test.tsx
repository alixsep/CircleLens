import { NextIntlClientProvider } from "next-intl"

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { NodeEditor } from "@/components/inspector/node-editor"
import messages from "@/i18n/messages/en.json"
import { createInitialPlan } from "@/lib/graph/plan"
import { DEFAULT_CAMERA } from "@/lib/graph/structure"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"
import type { GraphState } from "@/store/use-graph-store"
import type { ReactNode } from "react"

function renderWithMessages(children: ReactNode) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {children}
    </NextIntlClientProvider>,
  )
}

function createNode(id: string, label: string): GraphRuntimeNode {
  return {
    id,
    label,
    W: 0,
    S: 0,
    R: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  }
}

function createStore(nodes: GraphRuntimeNode[], edges: GraphEdge[]): GraphState {
  return {
    nodeIdCounter: 10,
    nodes,
    edges,
    plan: createInitialPlan(),
    camera: DEFAULT_CAMERA,
    cameraTarget: null,
    selectedNodeId: "n1",
    selectedEdgeId: null,
    edgeReturnNodeId: null,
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

describe("NodeEditor", () => {
  it("shows all relationships sorted from strongest to weakest", () => {
    const nodes = [
      createNode("n1", "Me"),
      createNode("n2", "Weak"),
      createNode("n3", "Strong"),
      createNode("n4", "Medium"),
    ]
    const edges: GraphEdge[] = [
      {
        id: "e1",
        source: "n2",
        target: "n1",
        type: 1,
        leverage: { sourceToTarget: 0, targetToSource: 0 },
      },
      {
        id: "e2",
        source: "n1",
        target: "n3",
        type: 5,
        leverage: { sourceToTarget: 0, targetToSource: 0 },
      },
      {
        id: "e3",
        source: "n4",
        target: "n1",
        type: 3,
        leverage: { sourceToTarget: 0, targetToSource: 0 },
      },
    ]

    renderWithMessages(<NodeEditor node={nodes[0]} store={createStore(nodes, edges)} />)

    const connectionButtons = screen.getAllByRole("button", { name: /^Connections:/ })
    expect(connectionButtons.map((button) => button.textContent)).toEqual([
      "Strong",
      "Medium",
      "Weak",
    ])
    expect(connectionButtons.every((button) => button.classList.contains("w-full"))).toBe(true)
    expect(connectionButtons[0].parentElement).toHaveClass("grid-cols-2")
    expect(screen.getByPlaceholderText("Node Name").closest("div.grid")).toHaveClass(
      "@inspector:grid-cols-3",
    )
  })

  it("opens a relationship inspector from a keyboard action", async () => {
    const user = userEvent.setup()
    const nodes = [createNode("n1", "Me"), createNode("n2", "Connected")]
    const edges: GraphEdge[] = [
      {
        id: "e1",
        source: "n2",
        target: "n1",
        type: 3,
        leverage: { sourceToTarget: 0, targetToSource: 0 },
      },
    ]
    const store = createStore(nodes, edges)

    renderWithMessages(<NodeEditor node={nodes[0]} store={store} />)

    screen.getByRole("button", { name: "Connections: Connected" }).focus()
    await user.keyboard("{Enter}")

    expect(store.setSelection).toHaveBeenCalledWith(null, "e1")
  })

  it("keeps notes about other people and drops a cleared note", async () => {
    const user = userEvent.setup()
    const friend = { ...createNode("n2", "Friend"), note: "x" }
    const store = createStore([createNode("n1", "Me"), friend], [])

    const { unmount } = renderWithMessages(<NodeEditor node={friend} store={store} />)
    const notes = screen.getByRole("textbox", { name: "Notes" })
    await user.type(notes, "y")
    expect(store.updateNode).toHaveBeenCalledWith("n2", { note: "xy" })
    await user.clear(notes)
    expect(store.updateNode).toHaveBeenCalledWith("n2", { note: undefined })
    unmount()

    renderWithMessages(<NodeEditor node={store.nodes[0]} store={store} />)
    expect(screen.queryByRole("textbox", { name: "Notes" })).not.toBeInTheDocument()
  })

  it("opens history and focus for a person, with no focus on yourself", async () => {
    const user = userEvent.setup()
    const nodes = [createNode("n1", "Me"), createNode("n2", "Friend")]
    const store = createStore(nodes, [])

    const { unmount } = renderWithMessages(<NodeEditor node={nodes[1]} store={store} />)
    await user.click(screen.getByRole("button", { name: "History" }))
    expect(useWorkspaceStore.getState().inspectorView).toBe("history")
    await user.click(screen.getByRole("button", { name: "Focus" }))
    expect(useWorkspaceStore.getState().inspectorView).toBe("focus")
    unmount()

    renderWithMessages(<NodeEditor node={nodes[0]} store={store} />)
    expect(screen.getByRole("button", { name: "History" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Focus" })).toBeDisabled()
  })

  it("keeps the self name editable", async () => {
    const user = userEvent.setup()
    const self = createNode("n1", "Me")
    const store = createStore([self], [])

    renderWithMessages(<NodeEditor node={self} store={store} />)

    const nameInput = screen.getByPlaceholderText("Node Name")
    expect(nameInput).toBeEnabled()
    await user.type(nameInput, "! ")
    expect(store.updateNode).toHaveBeenCalledWith("n1", { label: "Me!" })
  })
})
