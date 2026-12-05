import { describe, expect, it } from "vitest"

import {
  createAnalysisContext,
  describeMove,
  getCapitalByGoal,
  getNetworkCapital,
  isPlayable,
  planMoves,
  weighCapital,
} from "@/lib/graph/analysis"

import type { AnalysisWeights, Reply } from "@/lib/graph/analysis"
import type { GraphEdge, GraphNode } from "@/lib/graph/structure"

const TODAY = "2026-06-01"
const WEALTH_FIRST: AnalysisWeights = { wealth: 1, social: 0, status: 0 }

function node(id: string, label: string, data: Partial<GraphNode> = {}): GraphNode {
  return { id, label, W: 0, R: 0, S: 0, ...data }
}

function edge(
  id: string,
  source: string,
  target: string,
  type: GraphEdge["type"],
  leverage: Partial<GraphEdge["leverage"]> = {},
): GraphEdge {
  return {
    id,
    source,
    target,
    type,
    leverage: { sourceToTarget: 0, targetToSource: 0, ...leverage },
  }
}

const nodes = [
  node("n1", "Me"),
  node("n2", "Ana", { W: 5, lastContact: "2026-04-22" }),
  node("n3", "Ben", { W: 4, lastContact: "2026-05-01" }),
  node("n4", "Cy", { W: 3 }),
  node("n5", "Dee", { lastContact: "2026-05-30" }),
  node("n6", "Eve", { W: 4 }),
]

const edges = [
  edge("e1", "n1", "n2", 4),
  edge("e2", "n1", "n3", 3, { targetToSource: 2 }),
  edge("e3", "n2", "n4", 4),
  edge("e4", "n1", "n5", 3, { sourceToTarget: -1, targetToSource: -1 }),
  edge("e5", "n1", "n6", 1),
]

const knownTwice = {
  nodes: [
    node("n1", "Me"),
    node("n2", "Ana", { W: 1, lastContact: TODAY }),
    node("n3", "Eve", { W: 1, lastContact: TODAY }),
    node("n4", "Cy", { W: 5 }),
  ],
  edges: [
    edge("e1", "n1", "n2", 5),
    edge("e2", "n1", "n3", 1),
    edge("e3", "n2", "n4", 5),
    edge("e4", "n3", "n4", 1),
  ],
}

type Scenario = { nodes?: GraphNode[]; edges?: GraphEdge[]; replies?: Record<string, Reply[]> }

function analyze(graph: Scenario = {}, today = TODAY) {
  return createAnalysisContext(
    graph.nodes ?? nodes,
    graph.edges ?? edges,
    WEALTH_FIRST,
    today,
    graph.replies,
  )
}

function cold(date: string): Reply {
  return { date, outcome: "cold" }
}

describe("planMoves", () => {
  it("rotates through keep, invest, reach and let go without repeating a person", () => {
    expect(planMoves(analyze(), 5, [])).toEqual([
      { kind: "keep", personId: "n2" },
      { kind: "ask", personId: "n3" },
      { kind: "revive", personId: "n6" },
      { kind: "letGo", personId: "n5" },
    ])
  })

  it("leads with the check-ins you scheduled once they come due, most overdue first", () => {
    const cadences: Record<string, number> = { n5: 1, n6: 7, n2: 365 }
    const scheduled = nodes.map((person) => ({ ...person, cadence: cadences[person.id] }))

    expect(planMoves(analyze({ nodes: scheduled }), 3, [])).toEqual([
      { kind: "keep", personId: "n5" },
      { kind: "keep", personId: "n6" },
      { kind: "ask", personId: "n3" },
    ])
  })

  it("respects the requested count and people already in the week", () => {
    expect(planMoves(analyze(), 2, ["n2"])).toEqual([
      { kind: "ask", personId: "n3" },
      { kind: "revive", personId: "n6" },
    ])
  })

  it("introduces a strong friend of a friend through the person who knows them", () => {
    const freshAna = nodes.map((person) =>
      person.id === "n2" ? { ...person, W: 1, lastContact: TODAY } : person,
    )

    expect(planMoves(analyze({ nodes: freshAna }), 1, ["n3", "n5", "n6"])).toEqual([
      { kind: "introduce", personId: "n4", partnerId: "n2" },
    ])
  })

  it("introduces through the warmest friend who knows them, whatever order ties were added in", () => {
    const reversed = { ...knownTwice, edges: [...knownTwice.edges].reverse() }
    const throughAna = [{ kind: "introduce", personId: "n4", partnerId: "n2" }]

    expect(planMoves(analyze(knownTwice), 1, [])).toEqual(throughAna)
    expect(planMoves(analyze(reversed), 1, [])).toEqual(throughAna)
    expect(getNetworkCapital(analyze(reversed))).toBe(getNetworkCapital(analyze(knownTwice)))
  })

  it("brokers between trusted people who sit in separate circles", () => {
    const peers = [
      node("n1", "Me"),
      node("n2", "Pia", { W: 5, lastContact: "2026-05-20" }),
      node("n3", "Quinn", { W: 4, lastContact: TODAY }),
      node("n4", "Rae", { W: 3, lastContact: TODAY }),
    ]
    const spokes = [edge("e1", "n1", "n2", 4), edge("e2", "n1", "n3", 4), edge("e3", "n1", "n4", 4)]

    expect(planMoves(analyze({ nodes: peers, edges: spokes }), 2, [])).toEqual([
      { kind: "give", personId: "n2" },
      { kind: "broker", personId: "n3", partnerId: "n4" },
    ])
  })

  it("waits before asking or giving again soon after the last contact", () => {
    const justSpoke = nodes.map((person) =>
      person.id === "n3" ? { ...person, lastContact: "2026-05-27" } : person,
    )

    expect(planMoves(analyze({ nodes: justSpoke }), 1, ["n2", "n5", "n6"])).toEqual([])
  })

  it("only invests in ties that are likely to last", () => {
    const fresh = nodes.map((person) =>
      person.id === "n6" ? { ...person, lastContact: "2026-04-01" } : person,
    )
    const closer = edges.map((tie) => (tie.id === "e5" ? { ...tie, type: 2 as const } : tie))
    const taken = ["n2", "n3", "n5"]

    expect(planMoves(analyze({ nodes: fresh, edges: closer }), 1, taken)).toEqual([
      { kind: "give", personId: "n6" },
    ])
    expect(planMoves(analyze({ nodes: fresh }), 1, taken)).toEqual([])
  })

  it("forgives one bad reply and steps back after two in a row", () => {
    const once = analyze({ replies: { n2: [cold("2026-05-25")], n3: [cold("2026-05-25")] } })
    const twice = analyze({ replies: { n2: [cold("2026-05-18"), cold("2026-05-25")] } })
    const forgotten = analyze({ replies: { n2: [cold("2025-05-18"), cold("2025-05-25")] } })

    expect(planMoves(once, 2, ["n5", "n6"])).toEqual([{ kind: "keep", personId: "n2" }])
    expect(describeMove({ kind: "keep", personId: "n2" }, once).facts).toEqual([
      { key: "worth", value: 99 },
      { key: "quiet", value: 40 },
      { key: "secondChance" },
    ])
    expect(planMoves(twice, 4, ["n5"])).toContainEqual({ kind: "letGo", personId: "n2" })
    expect(planMoves(twice, 4, ["n5"])).not.toContainEqual({ kind: "keep", personId: "n2" })
    expect(describeMove({ kind: "letGo", personId: "n2" }, twice).facts).toContainEqual({
      key: "coldTwice",
    })
    expect(planMoves(forgotten, 1, [])).toEqual([{ kind: "keep", personId: "n2" }])
  })
})

describe("isPlayable", () => {
  it("only keeps moves whose ties still stand", () => {
    const introduce = { kind: "introduce", personId: "n4", partnerId: "n2" } as const
    const broker = { kind: "broker", personId: "n3", partnerId: "n5" } as const
    const keep = { kind: "keep", personId: "n2" } as const

    expect([introduce, broker, keep].every((move) => isPlayable(move, analyze()))).toBe(true)
    expect(isPlayable(introduce, analyze({ edges: [...edges, edge("e6", "n1", "n4", 1)] }))).toBe(
      false,
    )
    expect(isPlayable(broker, analyze({ edges: [...edges, edge("e6", "n3", "n5", 1)] }))).toBe(
      false,
    )
    expect(isPlayable(keep, analyze({ edges: edges.filter(({ id }) => id !== "e1") }))).toBe(false)
  })
})

describe("getNetworkCapital", () => {
  it("ignores the calendar and logged contact dates", () => {
    const now = getNetworkCapital(analyze())

    expect(getNetworkCapital(analyze({}, "2027-06-01"))).toBe(now)
    expect(
      getNetworkCapital(
        analyze({ nodes: nodes.map((person) => ({ ...person, lastContact: TODAY })) }),
      ),
    ).toBe(now)
  })

  it("grows with warmer and stronger ties", () => {
    const now = getNetworkCapital(analyze())
    const warmer = edges.map((tie) =>
      tie.id === "e1" ? { ...tie, leverage: { ...tie.leverage, targetToSource: 1 } } : tie,
    )
    const stronger = edges.map((tie) => (tie.id === "e1" ? { ...tie, type: 5 as const } : tie))

    expect(getNetworkCapital(analyze({ edges: warmer }))).toBeGreaterThan(now)
    expect(getNetworkCapital(analyze({ edges: stronger }))).toBeGreaterThan(now)
  })

  it("keeps the warmer route when a weaker direct tie is added", () => {
    const direct = { ...knownTwice, edges: [...knownTwice.edges, edge("e5", "n1", "n4", 1)] }

    expect(getNetworkCapital(analyze(direct))).toBe(getNetworkCapital(analyze(knownTwice)))
  })

  it("splits into goals that weigh back to the same capital under any weights", () => {
    const balanced = { wealth: 1, social: 1, status: 1 }
    const byGoal = getCapitalByGoal(analyze())

    expect(weighCapital(byGoal, WEALTH_FIRST)).toBe(getNetworkCapital(analyze()))
    expect(weighCapital(byGoal, balanced)).toBe(
      getNetworkCapital(createAnalysisContext(nodes, edges, balanced, TODAY)),
    )
  })
})
