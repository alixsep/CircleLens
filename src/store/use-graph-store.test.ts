import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  GRAPH_RECOVERY_STORAGE_KEY,
  GRAPH_STORAGE_KEY,
  readGraphText,
} from "@/lib/graph/persistence"
import { createInitialGraph, hydrateRuntimeNodes, ME_NODE_ID } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"

import type { GraphData } from "@/lib/graph/structure"

const BACKUP_STORAGE_KEY = "network_graph_backup_v2"
const LEGACY_STORAGE_KEY = "network_graph_state_v1"
const PASSPHRASE = "violet tram orbit"
const SECRETS = { passphrase: PASSPHRASE, recoveryKey: "7K2M-9QXR-4TBN-H8WD-3FJC-PV6Z" }
const initialState = useGraphStore.getState()
const createGraph = () => createInitialGraph({ me: "Me", targetA: "Ana", targetB: "Ben" })
const store = () => useGraphStore.getState()
const saved = (key = GRAPH_STORAGE_KEY) =>
  readGraphText(localStorage.getItem(key), store().vault) as Promise<GraphData>

function load(graph: GraphData = createGraph()) {
  useGraphStore.setState({
    nodeIdCounter: graph.nodeIdCounter,
    nodes: hydrateRuntimeNodes(graph),
    edges: graph.edges,
    plan: graph.plan,
    access: "open",
  })
}

describe("useGraphStore", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    useGraphStore.setState(initialState, true)
  })

  describe("persistence", () => {
    it("keeps damaged saves aside and falls back to the last valid backup", async () => {
      const backup = createGraph()
      backup.nodes[1].label = "Recovered"
      localStorage.setItem(GRAPH_STORAGE_KEY, "{damaged")
      localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(backup))

      await store().loadGraph(createGraph())

      expect(store().nodes[1].label).toBe("Recovered")
      expect(store().persistenceIssue).toBe("recoveredBackup")
      expect(localStorage.getItem(GRAPH_STORAGE_KEY)).toBe("{damaged")
      expect(localStorage.getItem(GRAPH_RECOVERY_STORAGE_KEY)).toBe("{damaged")
    })

    it("starts from the fallback without losing an unreadable save that has no backup", async () => {
      const invalid = JSON.stringify({ ...createGraph(), nodeIdCounter: -1 })
      localStorage.setItem(GRAPH_STORAGE_KEY, invalid)

      await store().loadGraph(createGraph())

      expect(store().persistenceIssue).toBe("invalidSavedGraph")
      expect(store().graphPersisted).toBe(false)
      expect(localStorage.getItem(GRAPH_RECOVERY_STORAGE_KEY)).toBe(invalid)
    })

    it("backs up the previous save, and pauses autosave when storage refuses a write", async () => {
      load()
      await store().saveGraph()
      store().updateNode("n2", { label: "Updated" })
      await store().saveGraphIfDirty()

      expect((await saved(BACKUP_STORAGE_KEY)).nodes[1].label).toBe("Ana")
      expect((await saved()).nodes[1].label).toBe("Updated")

      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("Quota exceeded", "QuotaExceededError")
      })
      store().updateNode("n2", { label: "Unsaved" })

      expect(await store().saveGraph()).toBe(false)
      expect(store()).toMatchObject({ graphDirty: true, autoSavePaused: true })
    })

    it("saves edits made while a save is running, in order", async () => {
      load()
      store().updateNode("n2", { label: "First" })
      void store().saveGraphIfDirty()
      await vi.waitFor(() => expect(store().graphDirty).toBe(false))
      store().updateNode("n2", { label: "Second" })
      await store().saveGraphIfDirty()

      expect((await saved()).nodes[1].label).toBe("Second")
      expect(store().graphDirty).toBe(false)
    })

    it("only takes another tab's save when nothing here is unsaved", async () => {
      load()
      localStorage.setItem(GRAPH_STORAGE_KEY, JSON.stringify({ ...createGraph(), edges: [] }))
      store().updateNode("n2", { label: "Mine" })
      await store().reloadSavedGraph()

      expect(store().nodes[1].label).toBe("Mine")

      await store().saveGraph()
      localStorage.setItem(GRAPH_STORAGE_KEY, JSON.stringify({ ...createGraph(), edges: [] }))
      await store().reloadSavedGraph()

      expect(store().edges).toEqual([])
    })

    it("rejects invalid imports without touching the current graph", async () => {
      load()
      const before = store().nodes

      expect(await store().importGraph("{")).toBe(false)
      expect(await store().importGraph(JSON.stringify({ ...createGraph(), edges: [{}] }))).toBe(
        false,
      )
      expect(store().nodes).toBe(before)
    })
  })

  describe("lock", () => {
    const plainCopies = () =>
      Object.values(localStorage).filter((value: string) => value.includes("Ana"))

    it("encrypts every saved copy, and opens only with the passphrase", async () => {
      load()
      await store().saveGraph()
      localStorage.setItem(GRAPH_RECOVERY_STORAGE_KEY, "{unreadable Ana")
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(createGraph()))

      expect(await store().changeLock(null, SECRETS)).toBe("changed")
      expect(plainCopies()).toEqual([])

      await store().lock()
      expect(store()).toMatchObject({ access: "locked", vault: null, nodes: [], past: [] })

      expect(await store().loadGraph(createGraph(), "wrong passphrase")).toBe(false)
      expect(store().access).toBe("locked")

      expect(await store().loadGraph(createGraph(), PASSPHRASE)).toBe(true)
      expect(store().nodes[1].label).toBe("Ana")
    })

    it("changes or removes the passphrase only after confirming the current one", async () => {
      load()
      await store().changeLock(null, SECRETS)

      expect(await store().changeLock("guess", null)).toBe("wrongPassphrase")
      expect(plainCopies()).toEqual([])

      expect(await store().changeLock(PASSPHRASE, null)).toBe("changed")
      expect(store().vault).toBeNull()
      expect((await saved()).nodes[1].label).toBe("Ana")
    })

    it("locks this tab when another tab locks the map or changes its passphrase", async () => {
      load()
      await store().saveGraph()
      const otherTab = createGraph()
      otherTab.nodes[1].label = "Other"
      await store().changeLock(null, SECRETS)
      const encrypted = localStorage.getItem(GRAPH_STORAGE_KEY)!
      await store().changeLock(PASSPHRASE, null)

      localStorage.setItem(GRAPH_STORAGE_KEY, encrypted)
      await store().reloadSavedGraph()
      expect(store().access).toBe("locked")

      localStorage.setItem(GRAPH_STORAGE_KEY, JSON.stringify(otherTab))
      await store().reloadSavedGraph()
      expect(store()).toMatchObject({ access: "open", vault: null })
      expect(store().nodes[1].label).toBe("Other")
    })

    it("opens with the recovery key under a new passphrase, keeping the recovery key", async () => {
      load()
      await store().changeLock(null, SECRETS)
      await store().lock()

      expect(await store().recover(createGraph(), "wrong-key", "fresh passphrase")).toBe(false)
      expect(store().access).toBe("locked")

      const typed = SECRETS.recoveryKey.toLowerCase().replaceAll("-", " ")
      expect(await store().recover(createGraph(), typed, "fresh passphrase")).toBe(true)
      expect(store().nodes[1].label).toBe("Ana")
      expect(plainCopies()).toEqual([])

      await store().lock()
      expect(await store().loadGraph(createGraph(), PASSPHRASE)).toBe(false)
      expect(await store().loadGraph(createGraph(), "fresh passphrase")).toBe(true)
      await store().lock()
      expect(await store().recover(createGraph(), SECRETS.recoveryKey, "third passphrase")).toBe(
        true,
      )
    })

    it("replaces the recovery key only with the passphrase", async () => {
      load()
      await store().changeLock(null, SECRETS)
      const recoveryKey = "AAAA-BBBB-CCCC-DDDD-EEEE-FFFF"

      expect(await store().changeLock("guess", { recoveryKey })).toBe("wrongPassphrase")
      expect(await store().changeLock(PASSPHRASE, { recoveryKey })).toBe("changed")
      await store().lock()

      expect(await store().recover(createGraph(), SECRETS.recoveryKey, PASSPHRASE)).toBe(false)
      expect(await store().recover(createGraph(), recoveryKey, PASSPHRASE)).toBe(true)
    })

    it("erases the map when the passphrase is forgotten", async () => {
      load()
      await store().changeLock(null, SECRETS)
      await store().lock()

      expect(await store().eraseGraph(createGraph())).toBe(true)
      expect(store()).toMatchObject({ access: "open", vault: null, graphPersisted: false })
      expect(localStorage.length).toBe(0)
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
      store().addNode("New", { x: 0, y: 0 })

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

  describe("tags", () => {
    it("tags people only with tags that exist, and deleting a tag takes it off everyone", () => {
      load()
      const dj = store().addTag("DJ")!
      expect(store().addTag("dj")).toBe(dj)

      store().tagPerson("n2", [dj, "gone", dj])
      expect(store().nodes[1].tags).toEqual([dj])

      store().deleteTag(dj)
      expect(store()).toMatchObject({ tags: [] })
      expect(store().nodes[1].tags).toBeUndefined()

      store().undo()
      expect(store().nodes[1].tags).toEqual([dj])
    })

    it("stops focusing on a tag once it is deleted", () => {
      load()
      const dj = store().addTag("DJ")!
      store().setFocus({ tagId: dj, goal: "status" }, "2026-06-01")

      store().deleteTag(dj)

      expect(store().plan.focus).toBeUndefined()
    })

    it("refuses a rename to an empty or taken name", () => {
      load()
      const dj = store().addTag("DJ")!
      store().addTag("Organizer")

      store().updateTag(dj, { name: " " })
      store().updateTag(dj, { name: "organizer" })
      store().updateTag(dj, { color: "violet" })

      expect(store().tags[0]).toEqual({ id: dj, name: "DJ", color: "violet" })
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
      store().addNode("Later", { x: 0, y: 0 })
      expect(store().undoMove(again)).toBe(false)
    })
  })
})
