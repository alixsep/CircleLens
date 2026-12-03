import { describe, expect, it } from "vitest"

import { createAnalysisContext } from "@/lib/graph/analysis"

import type { GraphEdge, GraphNode } from "@/lib/graph/structure"

function node(id: string, W = 0): GraphNode {
  return { id, label: id, W, R: 0, S: 0 }
}

function edge(source: string, target: string): GraphEdge {
  return {
    id: `${source}-${target}`,
    source,
    target,
    type: 5,
    leverage: { sourceToTarget: 0, targetToSource: 0 },
  }
}

const nodes = [
  node("n1"),
  node("a", 5),
  node("b", 5),
  node("c", 5),
  node("d", 5),
  node("e"),
  node("f"),
  node("g"),
  node("h"),
  node("i"),
  node("j"),
  node("x"),
]

const edges = [
  edge("n1", "a"),
  edge("a", "b"),
  edge("a", "d"),
  edge("b", "c"),
  edge("c", "d"),
  edge("n1", "f"),
  edge("f", "g"),
  edge("g", "e"),
  edge("n1", "e"),
  edge("n1", "h"),
  edge("h", "i"),
  edge("i", "j"),
]

const { tieByPersonId } = createAnalysisContext(
  nodes,
  edges,
  { wealth: 1, social: 0, status: 0 },
  "2026-06-01",
)

function strandedBy(personId: string) {
  return tieByPersonId.get(personId)?.stranded.map((person) => person.id)
}

describe("stranded people", () => {
  it("includes every branch and loop that only hangs off one tie", () => {
    expect(strandedBy("a")).toEqual(["b", "c", "d"])
  })

  it("follows a chain to its end", () => {
    expect(strandedBy("h")).toEqual(["i", "j"])
  })

  it("leaves out people with another route, even when found through the tie first", () => {
    expect(strandedBy("f")).toEqual([])
    expect(strandedBy("e")).toEqual([])
  })
})

describe("tie value", () => {
  it("adds the reach of everyone only reachable through the tie", () => {
    expect(tieByPersonId.get("a")?.value).toBeCloseTo(1 + 0.5 + 0.5 + 0.25)
  })
})
