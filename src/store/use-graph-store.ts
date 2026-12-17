import { create } from "zustand"

import { centerCameraOn, DEFAULT_CAMERA, glideCamera } from "@/lib/graph/canvas/camera"
import { addContacts } from "@/lib/graph/contacts"
import { addMetPerson } from "@/lib/graph/meeting"
import {
  eraseSavedGraph,
  findSealedGraph,
  loadPersistedGraph,
  persistGraphWithBackup,
  readGraphText,
  recodeSavedGraph,
} from "@/lib/graph/persistence"
import {
  createInitialPlan,
  forgetContact,
  forgetPerson,
  forgetTag,
  logContact,
  MOVES_PER_WEEK,
  replanWeek,
  resolveMove,
  reviseContact,
  revisePlan,
  skipMove,
  syncPlan,
} from "@/lib/graph/plan"
import {
  createEdge,
  createGraphData,
  createNodeIds,
  edgeConnectsNodes,
  EdgeLeverageSchema,
  EdgeSchema,
  getOppositeNodeId,
  hydrateRuntimeNodes,
  ME_NODE_ID,
  NodeSchema,
  toDomainNode,
} from "@/lib/graph/structure"
import { createTag, findTag, keepKnownTags, TagSchema } from "@/lib/graph/tags"
import { orNothing } from "@/lib/utils"
import { isSealedBy, matchesPassphrase, openVault, rekeyVault } from "@/lib/vault"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { ContactCard } from "@/lib/contacts"
import type { AnalysisWeights, Focus, MoveOutcome } from "@/lib/graph/analysis"
import type { Camera, Point } from "@/lib/graph/canvas/camera"
import type { ContactMatch } from "@/lib/graph/contacts"
import type { Meeting } from "@/lib/graph/meeting"
import type { PersistenceIssue } from "@/lib/graph/persistence"
import type { Contact, Plan } from "@/lib/graph/plan"
import type {
  EdgeLeverageDirection,
  GraphData,
  GraphEdge,
  GraphNode,
  GraphRuntimeNode,
} from "@/lib/graph/structure"
import type { Tag } from "@/lib/graph/tags"
import type { Secrets, Vault } from "@/lib/vault"

const HISTORY_LIMIT = 100
const HISTORY_MERGE_MS = 1000

export type Snapshot = Pick<GraphState, "nodeIdCounter" | "nodes" | "edges" | "plan" | "tags">
type LockChange = "changed" | "wrongPassphrase" | "saveFailed"

let lastChange = { key: "", at: 0 }
let storageQueue = Promise.resolve()
let saveQueued = false

function enqueue<T>(task: () => Promise<T>) {
  const run = storageQueue.then(task)
  storageQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

const NO_SELECTION = {
  selectedNodeId: null,
  selectedEdgeId: null,
  edgeReturnNodeId: null,
  connectingMode: false,
}

const FRESH_VIEW = {
  ...NO_SELECTION,
  camera: DEFAULT_CAMERA,
  cameraTarget: null,
  draggedNodeId: null,
}

function emptyGraph(): Snapshot {
  return { nodeIdCounter: 1, nodes: [], edges: [], plan: createInitialPlan(), tags: [] }
}

function lockedState() {
  useWorkspaceStore.getState().resetWorkspace()
  return {
    ...emptyGraph(),
    ...FRESH_VIEW,
    ...forgetHistory(),
    access: "locked" as const,
    vault: null,
    graphDirty: false,
  }
}

async function openSavedGraph(fallbackGraph: GraphData, vault: Vault | null) {
  const { graph, issue } = await loadPersistedGraph(localStorage, vault)
  useWorkspaceStore.getState().resetWorkspace()

  return {
    ...toGraphState(graph ?? fallbackGraph),
    ...FRESH_VIEW,
    ...forgetHistory(),
    access: "open" as const,
    vault,
    graphDirty: issue === "recoveredBackup",
    graphPersisted: graph !== null,
    persistenceIssue: issue,
    autoSavePaused: issue === "storageUnavailable" || issue === "saveFailed",
  }
}

function toGraphState(data: GraphData) {
  return {
    nodeIdCounter: data.nodeIdCounter,
    nodes: hydrateRuntimeNodes(data),
    edges: data.edges,
    plan: data.plan,
    tags: data.tags,
  }
}

function takeSnapshot({ nodeIdCounter, nodes, edges, plan, tags }: Snapshot): Snapshot {
  return { nodeIdCounter, nodes, edges, plan, tags }
}

function forgetHistory() {
  lastChange = { key: "", at: 0 }
  return { past: [], future: [] }
}

/** Records an undo step unless it continues a same-key edit, such as typing or dragging a slider. */
function commit(state: GraphState, changes: Partial<GraphState>, key = "") {
  const at = Date.now()
  const merges = key !== "" && key === lastChange.key && at - lastChange.at < HISTORY_MERGE_MS
  lastChange = { key, at }

  return {
    past: merges ? state.past : [...state.past, takeSnapshot(state)].slice(-HISTORY_LIMIT),
    future: [],
    ...changes,
    graphDirty: true,
  }
}

function keepSelection(state: GraphState, { nodes, edges }: Pick<Snapshot, "nodes" | "edges">) {
  const keep = (id: string | null, items: { id: string }[]) =>
    items.some((item) => item.id === id) ? id : null

  return {
    selectedNodeId: keep(state.selectedNodeId, nodes),
    selectedEdgeId: keep(state.selectedEdgeId, edges),
    edgeReturnNodeId: keep(state.edgeReturnNodeId, nodes),
    draggedNodeId: null,
    connectingMode: false,
  }
}

function restore(state: GraphState, snapshot: Snapshot) {
  const live = new Map(state.nodes.map((node) => [node.id, node]))
  const nodes = snapshot.nodes.map((node) => {
    const current = live.get(node.id)
    return current ? { ...node, x: current.x, y: current.y, vx: current.vx, vy: current.vy } : node
  })

  forgetHistory()
  return { ...snapshot, nodes, ...keepSelection(state, { nodes, edges: snapshot.edges }) }
}

interface GraphState {
  nodeIdCounter: number
  nodes: GraphRuntimeNode[]
  edges: GraphEdge[]
  plan: Plan
  tags: Tag[]
  camera: Camera
  cameraTarget: Camera | null
  selectedNodeId: string | null
  selectedEdgeId: string | null
  edgeReturnNodeId: string | null
  draggedNodeId: string | null
  connectingMode: boolean
  access: "loading" | "locked" | "open"
  vault: Vault | null
  graphDirty: boolean
  graphPersisted: boolean
  persistenceIssue: PersistenceIssue | null
  autoSavePaused: boolean
  past: Snapshot[]
  future: Snapshot[]
  undo: () => boolean
  redo: () => boolean
  loadGraph: (fallbackGraph: GraphData, passphrase?: string) => Promise<boolean>
  reloadSavedGraph: () => Promise<void>
  saveGraph: () => Promise<boolean>
  saveGraphIfDirty: () => Promise<void>
  lock: () => Promise<void>
  recover: (fallbackGraph: GraphData, recoveryKey: string, passphrase: string) => Promise<boolean>
  checkPassphrase: (passphrase: string) => Promise<boolean>
  changeLock: (current: string | null, secrets: Partial<Secrets> | null) => Promise<LockChange>
  eraseGraph: (fallbackGraph: GraphData) => Promise<boolean>
  importGraph: (text: string, vault?: Vault | null) => Promise<boolean>
  replaceGraph: (graph: GraphData) => void
  clearPersistenceIssue: () => void
  setCamera: (camera: Camera) => void
  glideCameraTo: (target: Camera) => void
  advanceCamera: (elapsedMs: number) => void
  setSelection: (nodeId: string | null, edgeId: string | null) => void
  revealNode: (nodeId: string) => void
  setDraggedNode: (nodeId: string | null) => void
  setConnectingMode: (mode: boolean) => void
  addNode: (label: string, position: Point) => void
  importContacts: (matches: ContactMatch[], chosen: ContactCard[], tagIds?: string[]) => boolean
  meetPerson: (meeting: Meeting, today: string) => string | null
  addTag: (name: string) => string | null
  updateTag: (id: string, changes: Partial<Omit<Tag, "id">>) => void
  deleteTag: (id: string) => void
  tagPerson: (personId: string, tagIds: string[]) => void
  updateNode: (id: string, data: Partial<Omit<GraphNode, "id">>) => void
  deleteNode: (id: string) => void
  addEdge: (source: string, target: string, type?: GraphEdge["type"]) => boolean
  updateEdge: (id: string, type: GraphEdge["type"]) => void
  updateEdgeLeverage: (id: string, direction: EdgeLeverageDirection, value: number) => void
  deleteEdge: (id: string) => void
  syncPlan: (today: string) => void
  setMovesPerWeek: (count: number, today: string) => void
  setPlanWeights: (weights: AnalysisWeights, today: string) => void
  setFocus: (focus: Focus | undefined, today: string) => void
  completeMove: (index: number, outcome: MoveOutcome, today: string) => Snapshot | null
  skipMove: (index: number, today: string) => boolean
  undoTo: (checkpoint: Snapshot) => boolean
  transact: <T>(change: () => T) => { result: T; checkpoint: Snapshot | null }
  logContact: (personId: string, contact: Contact) => void
  reviseContact: (personId: string, previous: Contact, next: Contact) => void
  forgetContact: (personId: string, contact: Contact) => void
}

export const useGraphStore = create<GraphState>((set, get) => ({
  ...emptyGraph(),
  ...FRESH_VIEW,
  access: "loading",
  vault: null,
  graphDirty: false,
  graphPersisted: false,
  persistenceIssue: null,
  autoSavePaused: false,
  past: [],
  future: [],

  undo: () => {
    const state = get()
    const snapshot = state.past.at(-1)
    if (!snapshot) return false

    set({
      ...restore(state, snapshot),
      past: state.past.slice(0, -1),
      future: [takeSnapshot(state), ...state.future],
      graphDirty: true,
    })
    return true
  },

  redo: () => {
    const state = get()
    const [snapshot, ...future] = state.future
    if (!snapshot) return false

    set({
      ...restore(state, snapshot),
      past: [...state.past, takeSnapshot(state)],
      future,
      graphDirty: true,
    })
    return true
  },

  loadGraph: (fallbackGraph, passphrase) =>
    enqueue(async () => {
      const sealed = findSealedGraph(localStorage)
      const vault =
        sealed && passphrase !== undefined
          ? await openVault(sealed, "passphrase", passphrase)
          : null
      if (sealed && !vault) {
        if (get().access !== "locked") set(lockedState())
        return false
      }

      set(await openSavedGraph(fallbackGraph, vault))
      return true
    }),

  recover: (fallbackGraph, recoveryKey, passphrase) =>
    enqueue(async () => {
      const sealed = findSealedGraph(localStorage)
      const recovered = sealed && (await openVault(sealed, "recoveryKey", recoveryKey))
      if (!recovered) return false

      const vault = await rekeyVault(recovered, { passphrase })
      const rekeyed = await recodeSavedGraph(localStorage, recovered, vault)
      const opened = await openSavedGraph(fallbackGraph, rekeyed ? vault : recovered)
      set(rekeyed ? opened : { ...opened, persistenceIssue: "saveFailed" })
      return true
    }),

  reloadSavedGraph: () =>
    enqueue(async () => {
      const { access, vault } = get()
      const sealed = findSealedGraph(localStorage)
      if (sealed && !isSealedBy(sealed, vault)) {
        if (access === "open") set(lockedState())
        return
      }

      const nextVault = sealed ? vault : null
      const { graph } = await loadPersistedGraph(localStorage, nextVault)
      if (!graph) return

      set((state) => {
        if (state.graphDirty && state.vault === nextVault) return state

        const next = toGraphState(graph)
        return {
          ...next,
          ...keepSelection(state, next),
          ...forgetHistory(),
          access: "open",
          vault: nextVault,
          graphPersisted: true,
        }
      })
    }),

  saveGraph: () => {
    saveQueued = true
    return enqueue(async () => {
      saveQueued = false
      const state = get()
      if (state.access !== "open") return false

      set({ graphDirty: false })
      const saved = await persistGraphWithBackup(localStorage, createGraphData(state), state.vault)
      set(
        saved
          ? { graphPersisted: true, persistenceIssue: null, autoSavePaused: false }
          : { graphDirty: true, persistenceIssue: "saveFailed", autoSavePaused: true },
      )
      return saved
    })
  },

  saveGraphIfDirty: () => {
    const state = get()
    if (state.graphDirty && !state.autoSavePaused && !saveQueued) void state.saveGraph()
    return storageQueue
  },

  lock: async () => {
    if (!get().vault) return

    await get().saveGraphIfDirty()
    set(lockedState())
  },

  checkPassphrase: async (passphrase) => {
    const { vault } = get()
    return vault !== null && matchesPassphrase(vault, passphrase)
  },

  changeLock: async (current, secrets) => {
    const change = await enqueue(async (): Promise<LockChange> => {
      const { vault } = get()
      if (vault && !(current !== null && (await matchesPassphrase(vault, current)))) {
        return "wrongPassphrase"
      }

      const nextVault = secrets && (await rekeyVault(vault, secrets))
      if (!(await recodeSavedGraph(localStorage, vault, nextVault))) return "saveFailed"

      set({ vault: nextVault })
      return "changed"
    })

    if (change === "changed") await get().saveGraph()
    return change
  },

  eraseGraph: async (fallbackGraph) => {
    const erased = await enqueue(async () => eraseSavedGraph(localStorage))
    return erased && get().loadGraph(fallbackGraph)
  },

  importGraph: async (text, vault = get().vault) => {
    const graph = await readGraphText(text, vault)
    if (graph) get().replaceGraph(graph)
    return graph !== null
  },

  replaceGraph: (graph) => {
    useWorkspaceStore.getState().resetWorkspace()
    set((state) => commit(state, { ...toGraphState(graph), ...FRESH_VIEW }))
  },

  clearPersistenceIssue: () => set({ persistenceIssue: null }),

  setCamera: (camera) => set({ camera, cameraTarget: null }),
  glideCameraTo: (cameraTarget) => set({ cameraTarget }),
  advanceCamera: (elapsedMs) =>
    set(({ camera, cameraTarget }) => {
      if (!cameraTarget) return {}

      const next = glideCamera(camera, cameraTarget, elapsedMs)
      return { camera: next, cameraTarget: next === cameraTarget ? null : cameraTarget }
    }),

  revealNode: (nodeId) => {
    const { nodes, camera, setSelection, glideCameraTo } = get()
    const node = nodes.find((candidate) => candidate.id === nodeId)
    if (!node) return

    setSelection(nodeId, null)
    glideCameraTo(centerCameraOn(camera, node))
  },

  setSelection: (nodeId, edgeId) => {
    const { nodes, edges, selectedNodeId } = get()

    if (nodes.some((node) => node.id === nodeId)) {
      set({ ...NO_SELECTION, selectedNodeId: nodeId })
      return
    }

    const edge = edges.find((candidate) => candidate.id === edgeId)
    if (!edge) {
      set(NO_SELECTION)
      return
    }

    const returnsToNode =
      selectedNodeId !== null && getOppositeNodeId(edge, selectedNodeId) !== null
    set({
      ...NO_SELECTION,
      selectedEdgeId: edge.id,
      edgeReturnNodeId: returnsToNode ? selectedNodeId : null,
    })
  },

  setDraggedNode: (nodeId) =>
    set(({ nodes }) => ({
      draggedNodeId: nodes.some((node) => node.id === nodeId) ? nodeId : null,
    })),

  setConnectingMode: (mode) =>
    set(({ nodes, selectedNodeId }) => ({
      connectingMode: mode && nodes.some((node) => node.id === selectedNodeId),
    })),

  addNode: (label, position) =>
    set((state) => {
      const { ids, nodeIdCounter } = createNodeIds(state.nodes, state.nodeIdCounter, 1)
      const node: GraphRuntimeNode = {
        id: ids[0],
        label,
        W: 0,
        S: 0,
        R: 0,
        ...position,
        vx: 0,
        vy: 0,
      }

      return commit(state, {
        nodes: [...state.nodes, node],
        nodeIdCounter,
        ...NO_SELECTION,
        selectedNodeId: node.id,
      })
    }),

  importContacts: (matches, chosen, tagIds = []) => {
    const state = get()
    const tags = keepKnownTags(state.tags, tagIds)
    const { changed, ...network } = addContacts(state, matches, chosen, tags)
    if (changed) set(commit(state, { ...network, ...keepSelection(state, network) }))
    return changed
  },

  meetPerson: (meeting, today) => {
    const state = get()
    const met = addMetPerson(state, meeting, today)
    if (!met) return null

    const { personId, ...changes } = met
    set(commit(state, changes))
    return personId
  },

  addTag: (name) => {
    const state = get()
    const existing = findTag(state.tags, name)
    if (existing) return existing.id

    const tag = createTag(state.tags, name)
    if (tag) set(commit(state, { tags: [...state.tags, tag] }))
    return tag?.id ?? null
  },

  updateTag: (id, changes) =>
    set((state) => {
      const tag = state.tags.find((candidate) => candidate.id === id)
      const parsed = tag && TagSchema.safeParse({ ...tag, ...changes })
      const taken = changes.name !== undefined && findTag(state.tags, changes.name)
      if (!parsed?.success || (taken && taken.id !== id)) return state

      return commit(
        state,
        { tags: state.tags.map((candidate) => (candidate === tag ? parsed.data : candidate)) },
        `tag:${id}:${Object.keys(changes).join()}`,
      )
    }),

  deleteTag: (id) =>
    set((state) =>
      commit(state, {
        tags: state.tags.filter((tag) => tag.id !== id),
        plan: forgetTag(state.plan, id),
        nodes: state.nodes.map((node) =>
          node.tags?.includes(id)
            ? { ...node, tags: orNothing(node.tags.filter((tag) => tag !== id)) }
            : node,
        ),
      }),
    ),

  tagPerson: (personId, tagIds) =>
    get().updateNode(personId, { tags: orNothing(keepKnownTags(get().tags, tagIds)) }),

  updateNode: (id, data) =>
    set((state) => {
      const node = state.nodes.find((candidate) => candidate.id === id)
      const parsed = node && NodeSchema.safeParse({ ...toDomainNode(node), ...data, id })
      if (!node || !parsed?.success) return state

      const { x, y, vx, vy } = node
      const next = { x, y, vx, vy, ...parsed.data }
      const changed = (Object.keys(data) as (keyof GraphNode)[]).filter(
        (key) => next[key] !== node[key],
      )
      if (changed.length === 0) return state

      return commit(
        state,
        { nodes: state.nodes.map((candidate) => (candidate === node ? next : candidate)) },
        `node:${id}:${changed.join()}`,
      )
    }),

  deleteNode: (id) => {
    if (id === ME_NODE_ID || !get().nodes.some((node) => node.id === id)) return

    set((state) => {
      const nodes = state.nodes.filter((node) => node.id !== id)
      const edges = state.edges.filter((edge) => edge.source !== id && edge.target !== id)

      return commit(state, {
        nodes,
        edges,
        plan: forgetPerson(state.plan, id),
        ...keepSelection(state, { nodes, edges }),
      })
    })
  },

  addEdge: (source, target, type) => {
    const { edges, nodes } = get()
    const exists = (nodeId: string) => nodes.some((node) => node.id === nodeId)
    const valid =
      source !== target &&
      exists(source) &&
      exists(target) &&
      !edges.some((edge) => edgeConnectsNodes(edge, source, target))

    if (!valid) {
      set({ connectingMode: false })
      return false
    }

    set((state) =>
      commit(state, {
        edges: [...state.edges, createEdge(state.edges, source, target, type)],
        connectingMode: false,
        edgeReturnNodeId: null,
      }),
    )
    return true
  },

  updateEdge: (id, type) => {
    if (!EdgeSchema.shape.type.safeParse(type).success) return

    set((state) => {
      const edge = state.edges.find((candidate) => candidate.id === id)
      if (!edge || edge.type === type) return state

      return commit(
        state,
        {
          edges: state.edges.map((candidate) =>
            candidate === edge ? { ...edge, type } : candidate,
          ),
        },
        `edge:${id}:type`,
      )
    })
  },

  updateEdgeLeverage: (id, direction, value) => {
    if (!EdgeLeverageSchema.shape[direction].safeParse(value).success) return

    set((state) => {
      const edge = state.edges.find((candidate) => candidate.id === id)
      if (!edge || edge.leverage[direction] === value) return state

      const updated = { ...edge, leverage: { ...edge.leverage, [direction]: value } }
      return commit(
        state,
        { edges: state.edges.map((candidate) => (candidate === edge ? updated : candidate)) },
        `edge:${id}:${direction}`,
      )
    })
  },

  deleteEdge: (id) => {
    if (!get().edges.some((edge) => edge.id === id)) return

    set((state) => {
      const deselect = state.selectedEdgeId === id

      return commit(state, {
        edges: state.edges.filter((edge) => edge.id !== id),
        selectedEdgeId: deselect ? null : state.selectedEdgeId,
        edgeReturnNodeId: deselect ? null : state.edgeReturnNodeId,
        connectingMode: false,
      })
    })
  },

  syncPlan: (today) =>
    set((state) => {
      const plan = syncPlan(state.plan, state, today)
      return plan === state.plan
        ? state
        : { plan, graphDirty: state.graphDirty || state.graphPersisted }
    }),

  setMovesPerWeek: (count, today) =>
    set((state) => {
      const movesPerWeek = Math.min(MOVES_PER_WEEK.max, Math.max(MOVES_PER_WEEK.min, count))
      const plan = replanWeek({ ...state.plan, movesPerWeek }, state, today)

      return commit(state, { plan }, "movesPerWeek")
    }),

  setPlanWeights: (weights, today) =>
    set((state) =>
      commit(state, { plan: revisePlan(state.plan, state, { weights }, today) }, "weights"),
    ),

  setFocus: (focus, today) =>
    set((state) => commit(state, { plan: revisePlan(state.plan, state, { focus }, today) })),

  completeMove: (index, outcome, today) => {
    const state = get()
    const resolution = resolveMove(state.plan, state, index, outcome, today)
    if (!resolution) return null

    set(commit(state, resolution))
    return get().past.at(-1) ?? null
  },

  skipMove: (index, today) => {
    const state = get()
    const plan = skipMove(state.plan, state, index, today)
    if (plan === state.plan) return false

    set(commit(state, { plan }))
    return true
  },

  undoTo: (checkpoint) => get().past.at(-1) === checkpoint && get().undo(),

  transact: (change) => {
    const before = get().past.at(-1)
    lastChange = { key: "", at: 0 }
    const result = change()
    const { past } = get()
    const first = before ? past.indexOf(before) + 1 : 0
    if (past.length > first + 1) set({ past: past.slice(0, first + 1) })

    return { result, checkpoint: past.length > first ? (get().past.at(-1) ?? null) : null }
  },

  logContact: (personId, contact) =>
    set((state) => commit(state, logContact(state.plan, state.nodes, personId, contact))),

  reviseContact: (personId, previous, next) =>
    set((state) => commit(state, reviseContact(state.plan, state.nodes, personId, previous, next))),

  forgetContact: (personId, contact) =>
    set((state) => commit(state, { plan: forgetContact(state.plan, personId, contact) })),
}))
