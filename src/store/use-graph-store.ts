import { create } from "zustand"

import { loadPersistedGraph, persistGraphWithBackup } from "@/lib/graph/persistence"
import {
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
} from "@/lib/graph/structure"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { PersistenceIssue } from "@/lib/graph/persistence"
import type {
  Camera,
  EdgeLeverageDirection,
  GraphData,
  GraphEdge,
  GraphNode,
  GraphRuntimeNode,
} from "@/lib/graph/structure"

const NUMERIC_ID_PATTERN = /^([a-z]+)(\d+)$/

function toGraphState(data: GraphData) {
  return {
    nodeIdCounter: data.nodeIdCounter,
    nodes: hydrateRuntimeNodes(data),
    edges: data.edges,
  }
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

function getNextEdgeId(edges: GraphEdge[]) {
  const usedIds = new Set(edges.map((edge) => edge.id))
  const highestNumericEdgeId = edges.reduce((highest, edge) => {
    const match = NUMERIC_ID_PATTERN.exec(edge.id)
    if (!match || match[1] !== "e") return highest

    return Math.max(highest, Number(match[2]))
  }, 0)
  let nextIdNumber = highestNumericEdgeId + 1

  while (usedIds.has(`e${nextIdNumber}`)) {
    nextIdNumber += 1
  }

  return `e${nextIdNumber}`
}

function getDomainNode(node: GraphRuntimeNode): GraphNode {
  return {
    id: node.id,
    label: node.label,
    W: node.W,
    S: node.S,
    R: node.R,
  }
}

function getCleanTransientState() {
  return {
    camera: DEFAULT_CAMERA,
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
  camera: Camera
  selectedNodeId: string | null
  selectedEdgeId: string | null
  edgeReturnNodeId: string | null
  draggedNodeId: string | null
  connectingMode: boolean
  graphDirty: boolean
  persistenceIssue: PersistenceIssue | null
  autoSavePaused: boolean
  loadGraph: (fallbackGraph: GraphData) => void
  /** Saves domain data and the current layout frame, even when the graph is clean. */
  saveGraph: () => boolean
  /** Flushes ordinary graph edits without treating physics movement as dirty. */
  saveGraphIfDirty: () => void
  importGraph: (jsonStr: string) => boolean
  clearPersistenceIssue: () => void
  setCamera: (camera: Camera) => void
  setSelection: (nodeId: string | null, edgeId: string | null) => void
  setDraggedNode: (nodeId: string | null) => void
  setConnectingMode: (mode: boolean) => void
  addNode: (label: string, position?: { x: number; y: number }) => void
  updateNode: (id: string, data: Partial<Omit<GraphNode, "id">>) => void
  deleteNode: (id: string) => void
  addEdge: (source: string, target: string) => boolean
  updateEdge: (id: string, type: GraphEdge["type"]) => void
  updateEdgeLeverage: (id: string, direction: EdgeLeverageDirection, value: number) => void
  deleteEdge: (id: string) => void
}

/** Central Zustand store for graph data, transient interaction state, and persistence. */
export const useGraphStore = create<GraphState>((set, get) => ({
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

  loadGraph: (fallbackGraph) => {
    if (typeof window === "undefined") return

    useWorkspaceStore.getState().resetWorkspace()

    const loadFallbackGraph = () => {
      set({
        ...toGraphState(fallbackGraph),
        ...getCleanTransientState(),
        graphDirty: false,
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
      graphDirty: persisted.issue === "recoveredBackup",
      persistenceIssue: persisted.issue,
      autoSavePaused: persisted.issue === "saveFailed" || persisted.issue === "storageUnavailable",
    })
  },

  saveGraph: () => {
    const { nodeIdCounter, nodes, edges } = get()
    const graph = createGraphData(nodeIdCounter, nodes, edges)

    if (!persistGraphWithBackup(localStorage, graph)) {
      set({ persistenceIssue: "saveFailed", autoSavePaused: true })
      return false
    }

    set({ graphDirty: false, persistenceIssue: null, autoSavePaused: false })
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

      useWorkspaceStore.getState().resetWorkspace()

      set({
        ...toGraphState(validated),
        ...getCleanTransientState(),
        graphDirty: true,
      })
      return true
    } catch {
      return false
    }
  },

  clearPersistenceIssue: () => set({ persistenceIssue: null }),

  setCamera: (camera) => set({ camera }),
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
        ...getDomainNode(node),
        ...data,
        id: node.id,
      })

      if (!nextDomainNode.success) return state

      const nextNode = { ...node, ...nextDomainNode.data }
      if (
        nextNode.label === node.label &&
        nextNode.W === node.W &&
        nextNode.S === node.S &&
        nextNode.R === node.R
      ) {
        return state
      }

      const nodes = [...state.nodes]
      nodes[nodeIndex] = nextNode

      return { nodes, graphDirty: true }
    }),

  deleteNode: (id) => {
    if (id === ME_NODE_ID || !get().nodes.some((node) => node.id === id)) return

    set((state) => ({
      nodes: state.nodes.filter((node) => node.id !== id),
      edges: state.edges.filter((edge) => edge.source !== id && edge.target !== id),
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

    const newEdge: GraphEdge = {
      id: getNextEdgeId(edges),
      source,
      target,
      type: 3,
      leverage: {
        sourceToTarget: 0,
        targetToSource: 0,
      },
    }
    set((state) => ({
      edges: [...state.edges, newEdge],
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
      edges: state.edges.filter((edge) => edge.id !== id),
      selectedEdgeId: state.selectedEdgeId === id ? null : state.selectedEdgeId,
      edgeReturnNodeId: state.selectedEdgeId === id ? null : state.edgeReturnNodeId,
      connectingMode: false,
      graphDirty: true,
    }))
  },
}))
