import { describe, expect, it } from "vitest"

import { createInitialPlan } from "@/lib/graph/plan"
import {
  createInitialGraph,
  edgeConnectsNodes,
  getOppositeNodeId,
  GRAPH_SIZE_LIMITS,
  GraphSchema,
  parseGraphData,
} from "@/lib/graph/structure"

const createTestGraph = () =>
  createInitialGraph({
    me: "Me",
    targetA: "Target A",
    targetB: "Target B",
  })

describe("graph structure", () => {
  it("accepts the starter graph", () => {
    expect(GraphSchema.safeParse(createTestGraph()).success).toBe(true)
  })

  it("rejects out-of-range node metrics and directional leverage", () => {
    const graph = createTestGraph()
    graph.nodes[0] = { ...graph.nodes[0], W: 6 }
    graph.edges[0] = {
      ...graph.edges[0],
      leverage: { ...graph.edges[0].leverage, sourceToTarget: -3 },
    }

    expect(GraphSchema.safeParse(graph).success).toBe(false)
  })

  it("rejects non-finite layout coordinates and invalid counters", () => {
    const graph = createTestGraph()

    expect(GraphSchema.safeParse({ ...graph, nodeIdCounter: -1 }).success).toBe(false)

    expect(
      GraphSchema.safeParse({
        ...graph,
        layout: {
          nodes: [{ ...graph.layout.nodes[0], x: Number.NaN }, ...graph.layout.nodes.slice(1)],
        },
      }).success,
    ).toBe(false)
  })

  it("requires exactly one layout entry for every node", () => {
    const graph = createTestGraph()

    expect(
      GraphSchema.safeParse({
        ...graph,
        layout: { nodes: graph.layout.nodes.slice(1) },
      }).success,
    ).toBe(false)

    expect(
      GraphSchema.safeParse({
        ...graph,
        layout: { nodes: [...graph.layout.nodes, graph.layout.nodes[0]] },
      }).success,
    ).toBe(false)
  })

  it("requires the protected self node", () => {
    const graph = createTestGraph()

    expect(
      GraphSchema.safeParse({
        ...graph,
        nodes: graph.nodes.slice(1),
        edges: [],
        layout: { nodes: graph.layout.nodes.slice(1) },
      }).success,
    ).toBe(false)
  })

  it("rejects duplicate ids, self-connections, and missing endpoints", () => {
    const graph = createTestGraph()

    expect(
      GraphSchema.safeParse({
        ...graph,
        nodes: [graph.nodes[0], { ...graph.nodes[1], id: graph.nodes[0].id }],
      }).success,
    ).toBe(false)

    expect(
      GraphSchema.safeParse({
        ...graph,
        edges: [
          {
            id: "e3",
            source: "n1",
            target: "n1",
            type: 3,
            leverage: { sourceToTarget: 0, targetToSource: 0 },
          },
        ],
      }).success,
    ).toBe(false)

    expect(
      GraphSchema.safeParse({
        ...graph,
        edges: [
          {
            id: "e3",
            source: "n1",
            target: "missing",
            type: 3,
            leverage: { sourceToTarget: 0, targetToSource: 0 },
          },
        ],
      }).success,
    ).toBe(false)
  })

  it("rejects duplicate relationships regardless of stored direction", () => {
    const graph = createTestGraph()
    graph.edges.push({
      id: "e3",
      source: "n2",
      target: "n1",
      type: 3,
      leverage: { sourceToTarget: 0, targetToSource: 0 },
    })

    expect(GraphSchema.safeParse(graph).success).toBe(false)
  })

  it("rejects graphs above the bounded local processing size", () => {
    const graph = createTestGraph()
    const extraNodes = Array.from({ length: GRAPH_SIZE_LIMITS.nodes }, (_, index) => ({
      id: `extra-${index}`,
      label: `Extra ${index}`,
      W: 0,
      S: 0,
      R: 0,
    }))
    const extraLayout = extraNodes.map((node) => ({
      nodeId: node.id,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
    }))

    expect(
      GraphSchema.safeParse({
        ...graph,
        nodes: [...graph.nodes, ...extraNodes],
        layout: { nodes: [...graph.layout.nodes, ...extraLayout] },
      }).success,
    ).toBe(false)
  })

  it("migrates the legacy combined node format with neutral leverage", () => {
    const legacyGraph = {
      nodeIdCounter: 3,
      nodes: [
        { id: "n1", label: "Me", W: 3, S: 3, R: 3, L: 0, x: 0, y: 0, vx: 0, vy: 0 },
        { id: "n2", label: "Ava", W: 2, S: 2, R: 2, L: 2, x: 10, y: 20, vx: 0, vy: 0 },
      ],
      edges: [{ id: "e1", source: "n1", target: "n2", type: 3 }],
    }

    expect(parseGraphData(legacyGraph)).toMatchObject({
      schemaVersion: 3,
      plan: createInitialPlan(),
      nodes: [{ id: "n1" }, { id: "n2" }],
      edges: [
        {
          leverage: { sourceToTarget: 0, targetToSource: 0 },
        },
      ],
      layout: {
        nodes: [{ nodeId: "n1" }, { nodeId: "n2", x: 10, y: 20 }],
      },
    })
  })

  it("migrates v2 graphs by starting an empty weekly plan", () => {
    const v2Graph = { ...createTestGraph(), schemaVersion: 2, plan: undefined }

    expect(parseGraphData(v2Graph)).toEqual(createTestGraph())
  })

  it("rejects weekly moves about people who are not in the graph", () => {
    const graph = createTestGraph()
    const week = {
      start: "2026-06-01",
      capital: { wealth: 0, social: 0, status: 0 },
      moves: [{ kind: "keep", personId: "n9" }],
    }

    expect(GraphSchema.safeParse({ ...graph, plan: { ...graph.plan, week } }).success).toBe(false)
  })

  it("only focuses on someone else in the graph", () => {
    const graph = createTestGraph()
    const focusOn = (personId: string) =>
      GraphSchema.safeParse({
        ...graph,
        plan: { ...graph.plan, focus: { personId, goal: "status" } },
      }).success

    expect(focusOn("n2")).toBe(true)
    expect(focusOn("n1")).toBe(false)
    expect(focusOn("n9")).toBe(false)
  })

  it("resolves relationships without depending on edge direction", () => {
    const edge = createTestGraph().edges[0]

    expect(edgeConnectsNodes(edge, "n2", "n1")).toBe(true)
    expect(getOppositeNodeId(edge, "n1")).toBe("n2")
    expect(getOppositeNodeId(edge, "n2")).toBe("n1")
  })
})
