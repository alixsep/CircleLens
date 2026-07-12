import { beforeEach, describe, expect, it, vi } from "vitest"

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
    camera: DEFAULT_CAMERA,
    selectedNodeId: null,
    selectedEdgeId: null,
    edgeReturnNodeId: null,
    draggedNodeId: null,
    connectingMode: false,
    graphDirty: false,
    persistenceIssue: null,
    autoSavePaused: false,
  })
}

function loadGraphIntoStore(graph: GraphData) {
  useGraphStore.setState({
    nodeIdCounter: graph.nodeIdCounter,
    nodes: hydrateRuntimeNodes(graph),
    edges: graph.edges,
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
        kind: "warmPath",
        nodeIds: ["n2"],
        edgeIds: ["e1"],
        color: "#22d3ee",
      },
    })

    expect(useGraphStore.getState().importGraph(JSON.stringify(graph))).toBe(true)

    expect(useGraphStore.getState()).toMatchObject({
      camera: DEFAULT_CAMERA,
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
})
