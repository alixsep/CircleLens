import { beforeEach, describe, expect, it, vi } from "vitest"

import { createInitialPlan } from "@/lib/graph/plan"
import {
  createInitialGraph,
  DEFAULT_CAMERA,
  GRAPH_BACKUP_STORAGE_KEY,
  GRAPH_RECOVERY_STORAGE_KEY,
  GRAPH_STORAGE_KEY,
  hydrateRuntimeNodes,
  INITIAL_NODE_ID_COUNTER,
  ME_NODE_ID,
} from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { GraphData } from "@/lib/graph/structure"

const createTestGraph = () =>
  createInitialGraph({
    me: "Me",
    targetA: "Target A",
    targetB: "Target B",
  })

function resetStore() {
  useGraphStore.setState({
    nodeIdCounter: INITIAL_NODE_ID_COUNTER,
    nodes: [],
    edges: [],
    plan: createInitialPlan(),
    camera: DEFAULT_CAMERA,
    cameraTarget: null,
    selectedNodeId: null,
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
  })
}

function loadGraphIntoStore(graph: GraphData) {
  useGraphStore.setState({
    nodeIdCounter: graph.nodeIdCounter,
    nodes: hydrateRuntimeNodes(graph),
    edges: graph.edges,
    plan: graph.plan,
    graphDirty: false,
  })
}

describe("useGraphStore", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    resetStore()
    useWorkspaceStore.getState().resetWorkspace()
  })

  it("preserves invalid saved data before loading fallback data", () => {
    const fallbackGraph = createTestGraph()
    const invalidGraph = {
      ...fallbackGraph,
      nodes: [{ ...fallbackGraph.nodes[0], W: 9 }],
      edges: [],
      layout: { nodes: [fallbackGraph.layout.nodes[0]] },
    }
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined)

    const invalidRaw = JSON.stringify(invalidGraph)
    localStorage.setItem(GRAPH_STORAGE_KEY, invalidRaw)
    useGraphStore.getState().loadGraph(fallbackGraph)

    expect(warnSpy).not.toHaveBeenCalled()
    expect(localStorage.getItem(GRAPH_STORAGE_KEY)).toBe(invalidRaw)
    expect(localStorage.getItem(GRAPH_RECOVERY_STORAGE_KEY)).toBe(invalidRaw)
    expect(useGraphStore.getState().persistenceIssue).toBe("invalidSavedGraph")
    expect(useGraphStore.getState().nodes.map((node) => node.id)).toEqual(
      fallbackGraph.nodes.map((node) => node.id),
    )
  })

  it("recovers the last valid backup without overwriting damaged primary data", () => {
    const fallbackGraph = createTestGraph()
    const backupGraph = createTestGraph()
    backupGraph.nodes[1] = { ...backupGraph.nodes[1], label: "Recovered" }
    const damagedRaw = "{damaged-json"
    localStorage.setItem(GRAPH_STORAGE_KEY, damagedRaw)
    localStorage.setItem(GRAPH_BACKUP_STORAGE_KEY, JSON.stringify(backupGraph))

    useGraphStore.getState().loadGraph(fallbackGraph)

    expect(useGraphStore.getState().nodes.some((node) => node.label === "Recovered")).toBe(true)
    expect(useGraphStore.getState().persistenceIssue).toBe("recoveredBackup")
    expect(localStorage.getItem(GRAPH_STORAGE_KEY)).toBe(damagedRaw)
    expect(localStorage.getItem(GRAPH_RECOVERY_STORAGE_KEY)).toBe(damagedRaw)
  })

  it("creates deterministic edge ids with neutral leverage", () => {
    loadGraphIntoStore(createTestGraph())

    expect(useGraphStore.getState().addEdge("n2", "n3")).toBe(true)

    expect(useGraphStore.getState().edges.at(-1)).toMatchObject({
      id: "e3",
      source: "n2",
      target: "n3",
      type: 3,
      leverage: { sourceToTarget: 0, targetToSource: 0 },
    })
  })

  it("skips occupied node ids when an imported counter is stale", () => {
    const graph = createTestGraph()
    loadGraphIntoStore({ ...graph, nodeIdCounter: 2 })

    useGraphStore.getState().addNode("New")

    expect(useGraphStore.getState().nodes.at(-1)).toMatchObject({ id: "n4", label: "New" })
    expect(useGraphStore.getState().nodeIdCounter).toBe(5)
  })

  it("does not auto-persist clean graphs but manual save captures the current layout", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().nodes[0].x = 321

    useGraphStore.getState().saveGraphIfDirty()
    expect(localStorage.getItem(GRAPH_STORAGE_KEY)).toBeNull()

    useGraphStore.getState().saveGraph()
    const savedGraph = JSON.parse(localStorage.getItem(GRAPH_STORAGE_KEY) ?? "{}")
    expect(savedGraph.layout.nodes[0].x).toBe(321)
  })

  it("auto-persists dirty domain edits and clears the dirty flag", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().updateNode("n2", { label: "Renamed" })

    useGraphStore.getState().saveGraphIfDirty()

    const savedGraph = JSON.parse(localStorage.getItem(GRAPH_STORAGE_KEY) ?? "{}")
    expect(savedGraph.nodes[1].label).toBe("Renamed")
    expect(useGraphStore.getState().graphDirty).toBe(false)
  })

  it("picks up another tab's save while keeping the camera and a surviving selection", () => {
    const graph = createTestGraph()
    const camera = { x: 40, y: -20, zoom: 2 }
    loadGraphIntoStore(graph)
    useGraphStore.setState({ camera, selectedNodeId: "n2", selectedEdgeId: graph.edges[0].id })

    const otherTab = {
      ...graph,
      edges: [],
      nodes: graph.nodes.map((node) => ({ ...node, label: `${node.label}!` })),
    }
    localStorage.setItem(GRAPH_STORAGE_KEY, JSON.stringify(otherTab))
    useGraphStore.getState().reloadSavedGraph()

    const state = useGraphStore.getState()
    expect(state.nodes[1].label).toBe("Target A!")
    expect(state.edges).toEqual([])
    expect(state.camera).toBe(camera)
    expect(state.selectedNodeId).toBe("n2")
    expect(state.selectedEdgeId).toBeNull()
  })

  it("keeps unsaved local edits instead of reloading another tab's save", () => {
    loadGraphIntoStore(createTestGraph())
    localStorage.setItem(GRAPH_STORAGE_KEY, JSON.stringify(createTestGraph()))
    useGraphStore.getState().updateNode("n2", { label: "Mine" })

    useGraphStore.getState().reloadSavedGraph()

    expect(useGraphStore.getState().nodes[1].label).toBe("Mine")
  })

  it("backs up the previous valid graph before replacing it", () => {
    const previousGraph = createTestGraph()
    localStorage.setItem(GRAPH_STORAGE_KEY, JSON.stringify(previousGraph))
    loadGraphIntoStore(previousGraph)
    useGraphStore.getState().updateNode("n2", { label: "Updated" })

    expect(useGraphStore.getState().saveGraph()).toBe(true)

    const backup = JSON.parse(localStorage.getItem(GRAPH_BACKUP_STORAGE_KEY) ?? "{}")
    const current = JSON.parse(localStorage.getItem(GRAPH_STORAGE_KEY) ?? "{}")
    expect(backup.nodes[1].label).toBe("Target A")
    expect(current.nodes[1].label).toBe("Updated")
  })

  it("pauses automatic saving after browser storage rejects a write", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().updateNode("n2", { label: "Unsaved" })
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError")
    })

    expect(useGraphStore.getState().saveGraph()).toBe(false)
    expect(useGraphStore.getState()).toMatchObject({
      graphDirty: true,
      autoSavePaused: true,
      persistenceIssue: "saveFailed",
    })
  })

  it("rejects invalid imports without mutating existing state", () => {
    const graph = createTestGraph()
    loadGraphIntoStore(graph)

    const imported = useGraphStore
      .getState()
      .importGraph(JSON.stringify({ ...graph, nodes: [{ ...graph.nodes[0], W: 99 }] }))

    expect(imported).toBe(false)
    expect(localStorage.getItem(GRAPH_STORAGE_KEY)).toBeNull()
    expect(useGraphStore.getState().nodes.map((node) => node.id)).toEqual(
      graph.nodes.map((node) => node.id),
    )
  })

  it("ignores invalid and nonexistent node updates without marking the graph dirty", () => {
    loadGraphIntoStore(createTestGraph())

    useGraphStore.getState().updateNode("n2", { W: 12 })
    useGraphStore.getState().updateNode("missing", { label: "Missing" })

    expect(useGraphStore.getState().nodes.find((node) => node.id === "n2")?.W).toBe(5)
    expect(useGraphStore.getState().graphDirty).toBe(false)
  })

  it("sets and clears the last contact date while rejecting malformed dates", () => {
    loadGraphIntoStore(createTestGraph())
    const lastContact = () => useGraphStore.getState().nodes[1].lastContact

    useGraphStore.getState().updateNode("n2", { lastContact: "2026-05-20" })
    expect(lastContact()).toBe("2026-05-20")

    useGraphStore.getState().updateNode("n2", { lastContact: "20 May" })
    expect(lastContact()).toBe("2026-05-20")

    useGraphStore.getState().saveGraphIfDirty()
    expect(JSON.parse(localStorage.getItem(GRAPH_STORAGE_KEY) ?? "{}").nodes[1].lastContact).toBe(
      "2026-05-20",
    )

    useGraphStore.getState().updateNode("n2", { lastContact: undefined })
    expect(lastContact()).toBeUndefined()
  })

  it("allows renaming the self node while protecting it from deletion", () => {
    loadGraphIntoStore(createTestGraph())

    useGraphStore.getState().updateNode(ME_NODE_ID, { label: "Someone else", W: 4 })
    useGraphStore.getState().deleteNode(ME_NODE_ID)

    expect(useGraphStore.getState().nodes.find((node) => node.id === ME_NODE_ID)).toMatchObject({
      label: "Someone else",
      W: 4,
    })
  })

  it("rejects edges with missing endpoints and invalid edge updates", () => {
    loadGraphIntoStore(createTestGraph())

    useGraphStore.getState().addEdge("n2", "missing")
    useGraphStore.getState().updateEdge("e1", 9 as never)
    useGraphStore.getState().updateEdgeLeverage("e1", "sourceToTarget", 3)

    expect(useGraphStore.getState().edges).toHaveLength(2)
    expect(useGraphStore.getState().edges[0]).toMatchObject({
      type: 4,
      leverage: { sourceToTarget: 0 },
    })
    expect(useGraphStore.getState().graphDirty).toBe(false)
  })

  it("updates each leverage direction independently", () => {
    loadGraphIntoStore(createTestGraph())

    useGraphStore.getState().updateEdgeLeverage("e1", "sourceToTarget", -2)
    useGraphStore.getState().updateEdgeLeverage("e1", "targetToSource", 2)

    expect(useGraphStore.getState().edges[0].leverage).toEqual({
      sourceToTarget: -2,
      targetToSource: 2,
    })
  })

  it("prevents duplicate undirected relationships", () => {
    loadGraphIntoStore(createTestGraph())

    expect(useGraphStore.getState().addEdge("n2", "n3")).toBe(true)
    expect(useGraphStore.getState().addEdge("n3", "n2")).toBe(false)

    expect(useGraphStore.getState().edges).toHaveLength(3)
  })

  it("clears connection mode whenever selection changes", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().setSelection("n2", null)
    useGraphStore.getState().setConnectingMode(true)

    useGraphStore.getState().setSelection("n3", null)

    expect(useGraphStore.getState()).toMatchObject({
      selectedNodeId: "n3",
      connectingMode: false,
    })
  })

  it("reveals a person by selecting them and centering the camera at the current zoom", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.setState({ camera: { x: 40, y: -20, zoom: 2 } })
    const { x, y } = useGraphStore.getState().nodes.find((node) => node.id === "n2")!

    useGraphStore.getState().revealNode("n2")
    useGraphStore.getState().advanceCamera(Number.POSITIVE_INFINITY)

    expect(useGraphStore.getState()).toMatchObject({
      selectedNodeId: "n2",
      camera: { x: -x * 2, y: -y * 2, zoom: 2 },
      cameraTarget: null,
    })
  })

  it("stops gliding as soon as the camera is moved by hand", () => {
    useGraphStore.getState().glideCameraTo({ x: 300, y: 0, zoom: 1 })
    useGraphStore.getState().setCamera({ x: 5, y: 5, zoom: 1 })
    useGraphStore.getState().advanceCamera(16)

    expect(useGraphStore.getState()).toMatchObject({
      camera: { x: 5, y: 5, zoom: 1 },
      cameraTarget: null,
    })
  })

  it("resets all transient workspace state when importing", () => {
    const graph = createTestGraph()
    loadGraphIntoStore(graph)
    useGraphStore.setState({
      camera: { x: 20, y: 30, zoom: 2 },
      selectedNodeId: "n2",
      draggedNodeId: "n2",
      connectingMode: true,
    })
    useWorkspaceStore.setState({
      inspectorOpen: true,
      inspectorView: "analysis",
      analysisHighlight: {
        pattern: "straight",
        nodeIds: ["n2"],
        edgeIds: ["e1"],
        color: "#22d3ee",
      },
    })

    expect(useGraphStore.getState().importGraph(JSON.stringify(graph))).toBe(true)

    expect(useGraphStore.getState()).toMatchObject({
      camera: DEFAULT_CAMERA,
      cameraTarget: null,
      selectedNodeId: null,
      selectedEdgeId: null,
      draggedNodeId: null,
      connectingMode: false,
    })
    expect(useWorkspaceStore.getState()).toMatchObject({
      inspectorOpen: false,
      inspectorView: "selection",
      analysisHighlight: null,
    })
  })

  it("remembers the node that opened an edge inspector", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().setSelection("n2", null)

    useGraphStore.getState().setSelection(null, "e1")

    expect(useGraphStore.getState()).toMatchObject({
      selectedNodeId: null,
      selectedEdgeId: "e1",
      edgeReturnNodeId: "n2",
    })
  })

  it("deletes ordinary nodes with all of their relationships", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().setSelection("n2", null)

    useGraphStore.getState().deleteNode("n2")

    expect(useGraphStore.getState().nodes.some((node) => node.id === "n2")).toBe(false)
    expect(
      useGraphStore.getState().edges.some((edge) => edge.source === "n2" || edge.target === "n2"),
    ).toBe(false)
    expect(useGraphStore.getState().selectedNodeId).toBeNull()
  })

  it("opens a weekly plan once and records how they responded", () => {
    loadGraphIntoStore(createTestGraph())
    const store = useGraphStore.getState()

    store.syncPlan("2026-06-01")
    const plan = useGraphStore.getState().plan
    useGraphStore.getState().syncPlan("2026-06-02")

    expect(plan.week?.moves.length).toBeGreaterThan(0)
    expect(useGraphStore.getState().plan).toBe(plan)
    expect(useGraphStore.getState().graphDirty).toBe(false)

    const [move] = plan.week?.moves ?? []
    useGraphStore.getState().completeMove(0, "warm", "2026-06-02")

    expect(useGraphStore.getState().plan.week?.moves[0].outcome).toBe("warm")
    expect(
      useGraphStore.getState().nodes.find((node) => node.id === move.personId)?.lastContact,
    ).toBe("2026-06-02")
  })

  it("undoes a recorded move until something else changes the graph", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().syncPlan("2026-06-01")
    const before = useGraphStore.getState()

    const checkpoint = useGraphStore.getState().completeMove(0, "warm", "2026-06-02")
    if (!checkpoint) throw new Error("Expected a resolved move")

    expect(useGraphStore.getState().undoMove(checkpoint)).toBe(true)
    expect(useGraphStore.getState().plan.week?.moves).toEqual(before.plan.week?.moves)
    expect(useGraphStore.getState().edges).toBe(before.edges)

    const again = useGraphStore.getState().completeMove(0, "warm", "2026-06-02")
    if (!again) throw new Error("Expected a resolved move")
    useGraphStore.getState().addNode("Later")

    expect(useGraphStore.getState().undoMove(again)).toBe(false)
  })

  it("undoes and redoes edits, treating a quick run of changes to one field as one step", () => {
    loadGraphIntoStore(createTestGraph())
    const label = () => useGraphStore.getState().nodes[1].label
    const store = useGraphStore.getState()

    store.updateNode("n2", { label: "A" })
    store.updateNode("n2", { label: "Ab" })
    store.updateNode("n2", { W: 1 })

    expect(useGraphStore.getState().past).toHaveLength(2)
    expect(store.undo()).toBe(true)
    expect(useGraphStore.getState().nodes[1]).toMatchObject({ label: "Ab", W: 5 })
    expect(store.undo()).toBe(true)
    expect(label()).toBe("Target A")
    expect(store.undo()).toBe(false)
    expect(store.redo()).toBe(true)
    expect(label()).toBe("Ab")

    store.addEdge("n2", "n3")

    expect(useGraphStore.getState().future).toEqual([])
    expect(store.redo()).toBe(false)
  })

  it("brings back a deleted person where they were while others stay where they moved", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().setSelection("n2", null)
    useGraphStore.getState().deleteNode("n2")
    useGraphStore.getState().nodes[0].x = 40

    useGraphStore.getState().undo()

    const { nodes, edges } = useGraphStore.getState()
    expect(nodes.map(({ id, x }) => [id, x])).toEqual([
      ["n1", 40],
      ["n2", 100],
      ["n3", -100],
    ])
    expect(edges).toHaveLength(2)
  })

  it("logs a contact as an undoable edit", () => {
    loadGraphIntoStore(createTestGraph())
    const contact = { date: "2026-06-01", outcome: "warm" as const, note: "Lunch" }

    useGraphStore.getState().logContact("n2", contact)

    expect(useGraphStore.getState().nodes[1].lastContact).toBe("2026-06-01")
    expect(useGraphStore.getState().plan.replies).toEqual({ n2: [contact] })

    useGraphStore.getState().forgetContact("n2", contact)
    expect(useGraphStore.getState().plan.replies).toEqual({})

    useGraphStore.getState().undo()
    expect(useGraphStore.getState().plan.replies).toEqual({ n2: [contact] })

    const revised = { date: "2026-06-03", outcome: "neutral" as const, note: "Lunch, then a walk" }
    useGraphStore.getState().reviseContact("n2", contact, revised)

    expect(useGraphStore.getState().plan.replies).toEqual({ n2: [revised] })
    expect(useGraphStore.getState().nodes[1].lastContact).toBe("2026-06-03")
  })

  it("saves plan changes only once the graph lives in storage", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().syncPlan("2026-06-01")

    expect(useGraphStore.getState().graphDirty).toBe(false)

    useGraphStore.setState({ graphPersisted: true })
    useGraphStore.getState().syncPlan("2026-06-08")

    expect(useGraphStore.getState().graphDirty).toBe(true)
  })

  it("clamps the weekly move count and drops moves about deleted people", () => {
    loadGraphIntoStore(createTestGraph())
    useGraphStore.getState().syncPlan("2026-06-01")
    useGraphStore.getState().setMovesPerWeek(9, "2026-06-01")

    expect(useGraphStore.getState().plan.movesPerWeek).toBe(5)

    const personIds = useGraphStore.getState().plan.week?.moves.map((move) => move.personId)
    personIds?.forEach((id) => useGraphStore.getState().deleteNode(id))

    expect(useGraphStore.getState().plan.week?.moves).toEqual([])
  })
})
