import { describe, expect, it } from "vitest"

import { addContacts, matchContacts } from "@/lib/graph/contacts"
import { createInitialGraph, GRAPH_SIZE_LIMITS, hydrateRuntimeNodes } from "@/lib/graph/structure"

import type { ContactCard } from "@/lib/contacts"

const card = (name: string, details: Partial<ContactCard> = {}): ContactCard => ({
  name,
  phones: [],
  emails: [],
  ...details,
})

function createNetwork() {
  const graph = createInitialGraph({ me: "Me", targetA: "Ana", targetB: "Ben" })
  const nodes = hydrateRuntimeNodes(graph)
  nodes[1].phones = ["+1 (555) 010-2030"]
  nodes[2].emails = ["Ben@Example.com"]

  return { nodeIdCounter: graph.nodeIdCounter, nodes, edges: graph.edges }
}

describe("matchContacts", () => {
  it("recognizes people by any number or email, whatever the formatting", () => {
    const { nodes } = createNetwork()
    const cards = [
      card("Ana S.", { phones: ["+15550102030"] }),
      card("B", { emails: ["ben@example.com"] }),
      card("Cy", { phones: ["555 010 9999"] }),
    ]

    expect(matchContacts(nodes, cards).map(({ personId }) => personId)).toEqual([
      "n2",
      "n3",
      undefined,
    ])
  })

  it("matches by name only when one person has that name and no contact details", () => {
    const { nodes } = createNetwork()
    const people = [
      ...nodes,
      { ...nodes[1], id: "n4", label: "Dee", phones: undefined },
      { ...nodes[1], id: "n5", label: "Eve", phones: undefined },
      { ...nodes[1], id: "n6", label: "Eve", phones: undefined },
    ]
    const cards = [card("ANA"), card("Dée"), card("Eve")]

    expect(matchContacts(people, cards).map(({ personId }) => personId)).toEqual([
      undefined,
      "n4",
      undefined,
    ])
  })
})

describe("addContacts", () => {
  it("adds only the chosen people as acquaintances and fills in details of known ones", () => {
    const network = createNetwork()
    const cards = [card("Ana", { phones: ["+1 555 010 2030", "+1 555 777 8888"] }), card("Cy")]
    const result = addContacts(network, matchContacts(network.nodes, cards), [cards[1]])

    expect(result.nodes.map(({ id, label }) => [id, label])).toEqual([
      ["n1", "Me"],
      ["n2", "Ana"],
      ["n3", "Ben"],
      ["n4", "Cy"],
    ])
    expect(result.nodes[1].phones).toEqual(["+1 (555) 010-2030", "+1 555 777 8888"])
    expect(result.edges.at(-1)).toMatchObject({ id: "e3", source: "n1", target: "n4", type: 1 })
  })

  it("never reuses an id, even when the stored counter is behind", () => {
    const network = { ...createNetwork(), nodeIdCounter: 2 }
    const result = addContacts(network, [], [card("Cy"), card("Dee")])

    expect(result.nodes.slice(3).map(({ id }) => id)).toEqual(["n4", "n5"])
    expect(result.nodeIdCounter).toBe(6)
  })

  it("places newcomers apart from each other and outside the current map", () => {
    const network = createNetwork()
    const result = addContacts(network, [], [card("Cy"), card("Dee"), card("Eve")])
    const reach = Math.max(...network.nodes.map(({ x, y }) => Math.hypot(x, y)))
    const added = result.nodes.slice(3)

    expect(added.every(({ x, y }) => Math.hypot(x, y) > reach)).toBe(true)
    expect(new Set(added.map(({ x, y }) => `${Math.round(x)}:${Math.round(y)}`)).size).toBe(3)
  })

  it("adds nobody past the size limit and nobody twice on a repeat import", () => {
    const network = createNetwork()
    const crowd = Array.from({ length: GRAPH_SIZE_LIMITS.nodes }, (_, index) =>
      card(`Person ${index}`, { phones: [`+1 555 ${String(index).padStart(7, "0")}`] }),
    )
    const first = addContacts(network, matchContacts(network.nodes, crowd), crowd)
    const again = matchContacts(first.nodes, crowd)

    expect(first.nodes).toHaveLength(GRAPH_SIZE_LIMITS.nodes)
    expect(again.filter(({ personId }) => !personId)).toHaveLength(3)
  })
})
