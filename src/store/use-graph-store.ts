import { create } from "zustand"

import { centerCameraOn, glideCamera } from "@/lib/graph/canvas/camera"
import { loadPersistedGraph, persistGraphWithBackup } from "@/lib/graph/persistence"
import {
  createInitialPlan,
  forgetContact,
  forgetPerson,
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
  DEFAULT_CAMERA,
  edgeConnectsNodes,
  EdgeLeverageSchema,
  EdgeSchema,
  getOppositeNodeId,
  hydrateRuntimeNodes,
  INITIAL_NODE_ID_COUNTER,
  ME_NODE_ID,
  NodeSchema,
  parseGraphData,
  toDomainNode,
} from "@/lib/graph/structure"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { AnalysisWeights, Focus, MoveOutcome } from "@/lib/graph/analysis"
import type { PersistenceIssue } from "@/lib/graph/persistence"
import type { Contact, Plan } from "@/lib/graph/plan"
import type {
  Camera,
  EdgeLeverageDirection,
  GraphData,
  GraphEdge,
  GraphNode,
  GraphRuntimeNode,
} from "@/lib/graph/structure"

const HISTORY_LIMIT = 100
const HISTORY_MERGE_MS = 1000

type Snapshot = Pick<GraphState, "nodeIdCounter" | "nodes" | "edges" | "plan">
type History = Pick<GraphState, "past" | "future">

const EMPTY_HISTORY: History = { past: [], future: [] }
let lastChange = { key: "", at: 0 }

function toGraphState(data: GraphData) {
  return {
    nodeIdCounter: data.nodeIdCounter,
    nodes: hydrateRuntimeNodes(data),
    edges: data.edges,
    plan: data.plan,
  }
}

function takeSnapshot({ nodeIdCounter, nodes, edges, plan }: Snapshot): Snapshot {
  return { nodeIdCounter, nodes, edges, plan }
}

function record(state: GraphState, key = ""): History {
  const at = Date.now()
  const merges = key !== "" && key === lastChange.key && at - lastChange.at < HISTORY_MERGE_MS
  lastChange = { key, at }

  return {
    past: merges ? state.past : [...state.past, takeSnapshot(state)].slice(-HISTORY_LIMIT),
    future: [],
  }
}

function forgetHistory() {
  lastChange = { key: "", at: 0 }
  return EMPTY_HISTORY
}

function keepSelection(state: GraphState, next: Pick<Snapshot, "nodes" | "edges">) {
  const keep = (id: string | null, items: { id: string }[]) =>
    items.some((item) => item.id === id) ? id : null

  return {
    selectedNodeId: keep(state.selectedNodeId, next.nodes),
    selectedEdgeId: keep(state.selectedEdgeId, next.edges),
    edgeReturnNodeId: keep(state.edgeReturnNodeId, next.nodes),
    draggedNodeId: null,
    connectingMode: false,
  }
}

function restore(state: GraphState, snapshot: Snapshot) {
  const current = new Map(state.nodes.map((node) => [node.id, node]))
  const nodes = snapshot.nodes.map((node) => {
    const live = current.get(node.id)

    return live ? { ...node, x: live.x, y: live.y, vx: live.vx, vy: live.vy } : node
  })

  forgetHistory()
  return { ...snapshot, nodes, ...keepSelection(state, { nodes, edges: snapshot.edges }) }
}

function getNextNodeIdentity(nodes: GraphRuntimeNode[], preferredCounter: number) {
  const usedIds = new Set(nodes.map((node) => node.id))
  let counter = Math.max(1, preferredCounter)

  while (usedIds.has(`n${counter}`)) {
    counter += 1
  }

  return {
    id: `n${counter}`,
    nextCounter: counter + 1,
  }
}

function getCleanTransientState() {
  return {
    camera: DEFAULT_CAMERA,
    cameraTarget: null,
    selectedNodeId: null,
    selectedEdgeId: null,
    edgeReturnNodeId: null,
    draggedNodeId: null,
    connectingMode: false,
  } as const
}

/** Client-side state and commands for the local editable graph workspace. */
export interface GraphState {
  nodeIdCounter: number
  nodes: GraphRuntimeNode[]
  edges: GraphEdge[]
  plan: Plan
  camera: Camera
  cameraTarget: Camera | null
  selectedNodeId: string | null
  selectedEdgeId: string | null
  edgeReturnNodeId: string | null
  draggedNodeId: string | null
  connectingMode: boolean
  graphDirty: boolean
  graphPersisted: boolean
  persistenceIssue: PersistenceIssue | null
  autoSavePaused: boolean
  past: Snapshot[]
  future: Snapshot[]
  undo: () => boolean
  redo: () => boolean
  loadGraph: (fallbackGraph: GraphData) => void
  reloadSavedGraph: () => void
  /** Saves domain data and the current layout frame, even when the graph is clean. */
  saveGraph: () => boolean
  /** Flushes ordinary graph edits without treating physics movement as dirty. */
  saveGraphIfDirty: () => void
  importGraph: (jsonStr: string) => boolean
  replaceGraph: (graph: GraphData) => void
  clearPersistenceIssue: () => void
  setCamera: (camera: Camera) => void
  glideCameraTo: (target: Camera) => void
  advanceCamera: (elapsedMs: number) => void
  setSelection: (nodeId: string | null, edgeId: string | null) => void
  revealNode: (nodeId: string) => void
  setDraggedNode: (nodeId: string | null) => void
  setConnectingMode: (mode: boolean) => void
  addNode: (label: string, position?: { x: number; y: number }) => void
  updateNode: (id: string, data: Partial<Omit<GraphNode, "id">>) => void
  deleteNode: (id: string) => void
  addEdge: (source: string, target: string) => boolean
  updateEdge: (id: string, type: GraphEdge["type"]) => void
  updateEdgeLeverage: (id: string, direction: EdgeLeverageDirection, value: number) => void
  deleteEdge: (id: string) => void
  syncPlan: (today: string) => void
  setMovesPerWeek: (count: number, today: string) => void
  setPlanWeights: (weights: AnalysisWeights, today: string) => void
  setFocus: (focus: Focus | undefined, today: string) => void
  completeMove: (index: number, outcome: MoveOutcome, today: string) => Snapshot | null
  skipMove: (index: number, today: string) => boolean
  undoMove: (checkpoint: Snapshot) => boolean
  logContact: (personId: string, contact: Contact) => void
  reviseContact: (personId: string, previous: Contact, next: Contact) => void
  forgetContact: (personId: string, contact: Contact) => void
}

/** Central Zustand store for graph data, transient interaction state, and persistence. */
export const useGraphStore = create<GraphState>((set, get) => ({
  nodeIdCounter: INITIAL_NODE_ID_COUNTER,
  nodes: [],
  edges: [],
  plan: createInitialPlan(),
  ...getCleanTransientState(),
  graphDirty: false,
  graphPersisted: false,
  persistenceIssue: null,
  autoSavePaused: false,
  ...EMPTY_HISTORY,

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

  loadGraph: (fallbackGraph) => {
    if (typeof window === "undefined") return

    useWorkspaceStore.getState().resetWorkspace()

    const loadFallbackGraph = () => {
      set({
        ...toGraphState(fallbackGraph),
        ...getCleanTransientState(),
        ...forgetHistory(),
        graphDirty: false,
        graphPersisted: false,
      })
    }

    const persisted = loadPersistedGraph(localStorage)

    if (!persisted.graph) {
      loadFallbackGraph()
      set({
        persistenceIssue: persisted.issue,
        autoSavePaused: persisted.issue === "storageUnavailable",
      })
      return
    }

    set({
      ...toGraphState(persisted.graph),
      ...getCleanTransientState(),
      ...forgetHistory(),
      graphDirty: persisted.issue === "recoveredBackup",
      graphPersisted: true,
      persistenceIssue: persisted.issue,
      autoSavePaused: persisted.issue === "saveFailed" || persisted.issue === "storageUnavailable",
    })
  },

  reloadSavedGraph: () => {
    const { graph } = loadPersistedGraph(localStorage)
    if (!graph) return

    set((state) => {
      if (state.graphDirty) return state

      const next = toGraphState(graph)

      return {
        ...next,
        ...keepSelection(state, next),
        ...forgetHistory(),
        graphPersisted: true,
      }
    })
  },

  saveGraph: () => {
    const { nodeIdCounter, nodes, edges, plan } = get()
    const graph = createGraphData(nodeIdCounter, nodes, edges, plan)

    if (!persistGraphWithBackup(localStorage, graph)) {
      set({ persistenceIssue: "saveFailed", autoSavePaused: true })
      return false
    }

    set({ graphDirty: false, graphPersisted: true, persistenceIssue: null, autoSavePaused: false })
    return true
  },

  saveGraphIfDirty: () => {
    const state = get()
    if (state.graphDirty && !state.autoSavePaused) state.saveGraph()
  },

  importGraph: (jsonStr) => {
    try {
      const validated = parseGraphData(JSON.parse(jsonStr))
      if (!validated) return false

      get().replaceGraph(validated)
      return true
    } catch {
      return false
    }
  },

  replaceGraph: (graph) => {
    useWorkspaceStore.getState().resetWorkspace()

    set((state) => ({
      ...toGraphState(graph),
      ...getCleanTransientState(),
      ...record(state),
      graphDirty: true,
    }))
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
  setSelection: (selectedNodeId, selectedEdgeId) => {
    const state = get()

    if (selectedNodeId !== null && state.nodes.some((node) => node.id === selectedNodeId)) {
      set({
        selectedNodeId,
        selectedEdgeId: null,
        edgeReturnNodeId: null,
        connectingMode: false,
      })
      return false
    }

    if (selectedEdgeId !== null) {
      const edge = state.edges.find((candidate) => candidate.id === selectedEdgeId)
      if (edge) {
        const edgeReturnNodeId =
          state.selectedNodeId && getOppositeNodeId(edge, state.selectedNodeId)
            ? state.selectedNodeId
            : null

        set({
          selectedEdgeId,
          selectedNodeId: null,
          edgeReturnNodeId,
          connectingMode: false,
        })
        return
      }
    }

    set({
      selectedNodeId: null,
      selectedEdgeId: null,
      edgeReturnNodeId: null,
      connectingMode: false,
    })
  },
  setDraggedNode: (draggedNodeId) => {
    set({
      draggedNodeId:
        draggedNodeId && get().nodes.some((node) => node.id === draggedNodeId)
          ? draggedNodeId
          : null,
    })
  },
  setConnectingMode: (connectingMode) => {
    const selectedNodeId = get().selectedNodeId
    set({
      connectingMode:
        connectingMode && selectedNodeId !== null
          ? get().nodes.some((node) => node.id === selectedNodeId)
          : false,
    })
  },

  addNode: (label, position) =>
    set((state) => {
      const { id, nextCounter } = getNextNodeIdentity(state.nodes, state.nodeIdCounter)
      const newNode: GraphRuntimeNode = {
        id,
        label,
        W: 0,
        S: 0,
        R: 0,
        x: position?.x ?? -state.camera.x / state.camera.zoom,
        y: position?.y ?? -state.camera.y / state.camera.zoom,
        vx: 0,
        vy: 0,
      }

      return {
        ...record(state),
        nodes: [...state.nodes, newNode],
        nodeIdCounter: nextCounter,
        selectedNodeId: newNode.id,
        selectedEdgeId: null,
        edgeReturnNodeId: null,
        connectingMode: false,
        graphDirty: true,
      }
    }),

  updateNode: (id, data) =>
    set((state) => {
      const nodeIndex = state.nodes.findIndex((node) => node.id === id)
      if (nodeIndex === -1) return state

      const node = state.nodes[nodeIndex]
      const nextDomainNode = NodeSchema.safeParse({
        ...toDomainNode(node),
        ...data,
        id: node.id,
      })

      if (!nextDomainNode.success) return state

      const { x, y, vx, vy } = node
      const nextNode = { x, y, vx, vy, ...nextDomainNode.data }
      const changed = Object.keys(data).filter(
        (key) => nextNode[key as keyof GraphNode] !== node[key as keyof GraphNode],
      )
      if (changed.length === 0) return state

      const nodes = [...state.nodes]
      nodes[nodeIndex] = nextNode

      return { ...record(state, `node:${id}:${changed.join()}`), nodes, graphDirty: true }
    }),

  deleteNode: (id) => {
    if (id === ME_NODE_ID || !get().nodes.some((node) => node.id === id)) return

    set((state) => ({
      ...record(state),
      nodes: state.nodes.filter((node) => node.id !== id),
      edges: state.edges.filter((edge) => edge.source !== id && edge.target !== id),
      plan: forgetPerson(state.plan, id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
      selectedEdgeId:
        state.selectedEdgeId &&
        state.edges.some(
          (edge) => edge.id === state.selectedEdgeId && (edge.source === id || edge.target === id),
        )
          ? null
          : state.selectedEdgeId,
      edgeReturnNodeId: state.edgeReturnNodeId === id ? null : state.edgeReturnNodeId,
      connectingMode: false,
      graphDirty: true,
    }))
  },

  addEdge: (source, target) => {
    const { edges, nodes } = get()
    const nodeIds = new Set(nodes.map((node) => node.id))

    if (
      source === target ||
      !nodeIds.has(source) ||
      !nodeIds.has(target) ||
      edges.some((edge) => edgeConnectsNodes(edge, source, target))
    ) {
      set({ connectingMode: false })
      return false
    }

    set((state) => ({
      ...record(state),
      edges: [...state.edges, createEdge(state.edges, source, target)],
      graphDirty: true,
      connectingMode: false,
      edgeReturnNodeId: null,
    }))
    return true
  },

  updateEdge: (id, type) => {
    const parsedType = EdgeSchema.shape.type.safeParse(type)
    if (!parsedType.success) return

    set((state) => {
      const edge = state.edges.find((candidate) => candidate.id === id)
      if (!edge || edge.type === parsedType.data) return state

      return {
        ...record(state, `edge:${id}:type`),
        edges: state.edges.map((candidate) =>
          candidate.id === id ? { ...candidate, type: parsedType.data } : candidate,
        ),
        graphDirty: true,
      }
    })
  },

  updateEdgeLeverage: (id, direction, value) => {
    const leverageSchema = EdgeLeverageSchema.shape[direction]
    const parsedValue = leverageSchema?.safeParse(value)
    if (!parsedValue?.success) return

    set((state) => {
      const edge = state.edges.find((candidate) => candidate.id === id)
      if (!edge || edge.leverage[direction] === parsedValue.data) return state

      return {
        ...record(state, `edge:${id}:${direction}`),
        edges: state.edges.map((candidate) =>
          candidate.id === id
            ? {
                ...candidate,
                leverage: { ...candidate.leverage, [direction]: parsedValue.data },
              }
            : candidate,
        ),
        graphDirty: true,
      }
    })
  },

  deleteEdge: (id) => {
    if (!get().edges.some((edge) => edge.id === id)) return

    set((state) => ({
      ...record(state),
      edges: state.edges.filter((edge) => edge.id !== id),
      selectedEdgeId: state.selectedEdgeId === id ? null : state.selectedEdgeId,
      edgeReturnNodeId: state.selectedEdgeId === id ? null : state.edgeReturnNodeId,
      connectingMode: false,
      graphDirty: true,
    }))
  },

  syncPlan: (today) =>
    set((state) => {
      const plan = syncPlan(state.plan, state, today)

      return plan === state.plan
        ? state
        : { plan, graphDirty: state.graphDirty || state.graphPersisted }
    }),

  setMovesPerWeek: (count, today) => {
    const movesPerWeek = Math.min(MOVES_PER_WEEK.max, Math.max(MOVES_PER_WEEK.min, count))

    set((state) => ({
      ...record(state, "movesPerWeek"),
      plan: replanWeek({ ...state.plan, movesPerWeek }, state, today),
      graphDirty: true,
    }))
  },

  setPlanWeights: (weights, today) =>
    set((state) => ({
      ...record(state, "weights"),
      plan: revisePlan(state.plan, state, { weights }, today),
      graphDirty: true,
    })),

  setFocus: (focus, today) =>
    set((state) => ({
      ...record(state),
      plan: revisePlan(state.plan, state, { focus }, today),
      graphDirty: true,
    })),

  completeMove: (index, outcome, today) => {
    const state = get()
    const resolution = resolveMove(state.plan, state, index, outcome, today)
    if (!resolution) return null

    const history = record(state)
    set({ ...resolution, ...history, graphDirty: true })
    return history.past.at(-1) ?? null
  },

  skipMove: (index, today) => {
    const state = get()
    const plan = skipMove(state.plan, state, index, today)
    if (plan === state.plan) return false

    set({ ...record(state), plan, graphDirty: true })
    return true
  },

  undoMove: (checkpoint) => get().past.at(-1) === checkpoint && get().undo(),

  logContact: (personId, contact) =>
    set((state) => ({
      ...record(state),
      ...logContact(state.plan, state.nodes, personId, contact),
      graphDirty: true,
    })),

  reviseContact: (personId, previous, next) =>
    set((state) => ({
      ...record(state),
      ...reviseContact(state.plan, state.nodes, personId, previous, next),
      graphDirty: true,
    })),

  forgetContact: (personId, contact) =>
    set((state) => ({
      ...record(state),
      plan: forgetContact(state.plan, personId, contact),
      graphDirty: true,
    })),
}))
