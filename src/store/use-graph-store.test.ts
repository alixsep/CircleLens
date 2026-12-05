import { beforeEach, describe, expect, it, vi } from "vitest"

import { GRAPH_RECOVERY_STORAGE_KEY, GRAPH_STORAGE_KEY } from "@/lib/graph/persistence"
import { createInitialGraph, hydrateRuntimeNodes, ME_NODE_ID } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"

import type { GraphData } from "@/lib/graph/structure"

const BACKUP_STORAGE_KEY = "network_graph_backup_v2"
const initialState = useGraphStore.getState()
const createGraph = () => createInitialGraph({ me: "Me", targetA: "Ana", targetB: "Ben" })
const store = () => useGraphStore.getState()
const saved = () => JSON.parse(localStorage.getItem(GRAPH_STORAGE_KEY) ?? "null") as GraphData

function load(graph: GraphData = createGraph()) {
  useGraphStore.setState({
    nodeIdCounter: graph.nodeIdCounter,
    nodes: hydrateRuntimeNodes(graph),
    edges: graph.edges,
    plan: graph.plan,
  })
}

describe("useGraphStore", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    useGraphStore.setState(initialState, true)
  })

  describe("persistence", () => {
    it("keeps damaged saves aside and falls back to the last valid backup", () => {
      const backup = createGraph()
      backup.nodes[1].label = "Recovered"
      localStorage.setItem(GRAPH_STORAGE_KEY, "{damaged")
      localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(backup))

      store().loadGraph(createGraph())

      expect(store().nodes[1].label).toBe("Recovered")
      expect(store().persistenceIssue).toBe("recoveredBackup")
      expect(localStorage.getItem(GRAPH_STORAGE_KEY)).toBe("{damaged")
      expect(localStorage.getItem(GRAPH_RECOVERY_STORAGE_KEY)).toBe("{damaged")
    })

    it("starts from the fallback without losing an unreadable save that has no backup", () => {
      const invalid = JSON.stringify({ ...createGraph(), nodeIdCounter: -1 })
      localStorage.setItem(GRAPH_STORAGE_KEY, invalid)

      store().loadGraph(createGraph())

      expect(store().persistenceIssue).toBe("invalidSavedGraph")
      expect(store().graphPersisted).toBe(false)
      expect(localStorage.getItem(GRAPH_RECOVERY_STORAGE_KEY)).toBe(invalid)
    })

    it("backs up the previous save, and pauses autosave when storage refuses a write", () => {
      load()
      store().saveGraph()
      store().updateNode("n2", { label: "Updated" })
      store().saveGraphIfDirty()

      expect(JSON.parse(localStorage.getItem(BACKUP_STORAGE_KEY)!).nodes[1].label).toBe("Ana")
      expect(saved().nodes[1].label).toBe("Updated")

      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("Quota exceeded", "QuotaExceededError")
      })
      store().updateNode("n2", { label: "Unsaved" })

      expect(store().saveGraph()).toBe(false)
      expect(store()).toMatchObject({ graphDirty: true, autoSavePaused: true })
    })

    it("only takes another tab's save when nothing here is unsaved", () => {
      load()
      localStorage.setItem(GRAPH_STORAGE_KEY, JSON.stringify({ ...createGraph(), edges: [] }))
      store().updateNode("n2", { label: "Mine" })
      store().reloadSavedGraph()

      expect(store().nodes[1].label).toBe("Mine")

      store().saveGraph()
      localStorage.setItem(GRAPH_STORAGE_KEY, JSON.stringify({ ...createGraph(), edges: [] }))
      store().reloadSavedGraph()

      expect(store().edges).toEqual([])
    })

    it("rejects invalid imports without touching the current graph", () => {
      load()
      const before = store().nodes

      expect(store().importGraph("{")).toBe(false)
      expect(store().importGraph(JSON.stringify({ ...createGraph(), edges: [{}] }))).toBe(false)
      expect(store().nodes).toBe(before)
    })
  })

  describe("editing", () => {
    it("rejects invalid values, duplicate ties in either direction, and deleting yourself", () => {
      load()
      store().updateNode("n2", { W: 12 })
      store().updateNode("n2", { lastContact: "20 May" })
      store().updateEdgeLeverage("e1", "sourceToTarget", 3)
      store().deleteNode(ME_NODE_ID)

      expect(store().addEdge("n3", "n2")).toBe(true)
      expect(store().addEdge("n2", "n3")).toBe(false)
      expect(store().nodes).toHaveLength(3)
      expect(store().nodes[1]).toMatchObject({ W: 5, lastContact: undefined })
      expect(store().edges[0].leverage.sourceToTarget).toBe(0)
    })

    it("gives new people an unused id even when the stored counter is stale", () => {
      load({ ...createGraph(), nodeIdCounter: 2 })
      store().addNode("New")

      expect(store().nodes.at(-1)?.id).toBe("n4")
      expect(store().nodeIdCounter).toBe(5)
    })

    it("deletes a person with their ties and plan, and undo brings them back in place", () => {
      load()
      store().logContact("n2", { date: "2026-06-01", outcome: "warm" })
      store().setSelection("n2", null)
      const { x } = store().nodes[1]

      store().deleteNode("n2")

      expect(store().edges.every(({ source, target }) => source !== "n2" && target !== "n2")).toBe(
        true,
      )
      expect(store().plan.replies).toEqual({})
      expect(store().selectedNodeId).toBeNull()

      store().nodes[0].x = 99
      store().undo()

      expect(store().nodes[1]).toMatchObject({ id: "n2", x })
      expect(store().nodes[0].x).toBe(99)
      expect(store().plan.replies.n2).toHaveLength(1)
    })
  })

  describe("contacts", () => {
    it("imports chosen contacts as one undo step and skips imports that change nothing", () => {
      load()
      const cards = ["Cy", "Dee"].map((name) => ({ name, phones: [], emails: [] }))
      store().importContacts([], cards)

      expect(store().nodes.map(({ label }) => label)).toEqual(["Me", "Ana", "Ben", "Cy", "Dee"])
      expect(store().past).toHaveLength(1)

      store().importContacts([{ card: cards[0], personId: "n4" }], [])
      expect(store().past).toHaveLength(1)

      store().undo()
      expect(store().nodes).toHaveLength(3)
    })
  })

  describe("history", () => {
    it("merges a quick run of edits to one field into a single undo step", () => {
      load()
      store().updateNode("n2", { label: "A" })
      store().updateNode("n2", { label: "An" })
      store().updateNode("n2", { W: 1 })

      expect(store().past).toHaveLength(2)

      store().undo()
      expect(store().nodes[1]).toMatchObject({ label: "An", W: 5 })
      store().undo()
      expect(store().nodes[1].label).toBe("Ana")
      expect(store().undo()).toBe(false)

      store().redo()
      store().addEdge("n2", "n3")
      expect(store().redo()).toBe(false)
    })

    it("undoes a recorded move only until something else changes", () => {
      load()
      store().syncPlan("2026-06-01")
      const moves = store().plan.week?.moves

      const checkpoint = store().completeMove(0, "warm", "2026-06-02")!
      expect(store().undoMove(checkpoint)).toBe(true)
      expect(store().plan.week?.moves).toEqual(moves)

      const again = store().completeMove(0, "warm", "2026-06-02")!
      store().addNode("Later")
      expect(store().undoMove(again)).toBe(false)
    })
  })
})
