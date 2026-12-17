import { describe, expect, it } from "vitest"

import { addMetPerson, readMeetingContext, saveMeetingContext } from "@/lib/graph/meeting"
import { createInitialGraph, hydrateRuntimeNodes } from "@/lib/graph/structure"

import type { Meeting } from "@/lib/graph/meeting"

const HOUR = 60 * 60 * 1000

function network() {
  const graph = createInitialGraph({ me: "Me", targetA: "Sina", targetB: "Ben" })
  return {
    ...graph,
    nodes: hydrateRuntimeNodes(graph),
    tags: [{ id: "t1", name: "DJ", color: "coral" as const }],
  }
}

const meeting = (changes: Partial<Meeting> = {}): Meeting => ({
  name: "Reza",
  detail: "",
  viaId: "n1",
  tagIds: [],
  note: "",
  met: true,
  ...changes,
})

describe("addMetPerson", () => {
  it("adds the person near whoever introduced you, tied to both of you, with the meeting logged", () => {
    const met = addMetPerson(
      network(),
      meeting({
        detail: "instagram.com/reza.beats",
        viaId: "n2",
        tagIds: ["t1", "gone"],
        note: " Played the closing set ",
      }),
      "2026-12-05",
    )!

    expect(met.nodes.at(-1)).toMatchObject({
      id: met.personId,
      label: "Reza",
      handles: ["instagram.com/reza.beats"],
      tags: ["t1"],
      lastContact: "2026-12-05",
      followUp: "2026-12-06",
    })
    expect(met.edges.slice(-2)).toMatchObject([
      { source: "n1", target: met.personId, type: 1 },
      { source: "n2", target: met.personId, type: 2 },
    ])
    expect(met.plan.replies[met.personId]).toEqual([
      { date: "2026-12-05", outcome: "neutral", note: "Played the closing set" },
    ])
  })

  it("ties people you met yourself only to you, and ignores a blank name", () => {
    const met = addMetPerson(network(), meeting({ detail: "+98 912 345 6789" }), "2026-12-05")!

    expect(met.edges.filter((edge) => edge.target === met.personId)).toHaveLength(1)
    expect(met.nodes.at(-1)?.phones).toEqual(["+98 912 345 6789"])
    expect(addMetPerson(network(), meeting({ name: "  " }), "2026-12-05")).toBeNull()
  })

  it("keeps someone you only heard of off your own ties and history, noting what you heard", () => {
    const heard = meeting({ viaId: "n2", met: false, note: "Books the warehouse nights" })
    const met = addMetPerson(network(), heard, "2026-12-05")!

    expect(met.edges.filter((edge) => edge.target === met.personId)).toMatchObject([
      { source: "n2", type: 2 },
    ])
    expect(met.nodes.at(-1)).toMatchObject({ note: "Books the warehouse nights" })
    expect(met.nodes.at(-1)?.lastContact).toBeUndefined()
    expect(met.nodes.at(-1)?.followUp).toBeUndefined()
    expect(met.plan.replies[met.personId]).toBeUndefined()
  })
})

describe("meeting context", () => {
  it("is remembered for a few hours", () => {
    saveMeetingContext(localStorage, { viaId: "n2", tagIds: ["t1"] }, 0)

    expect(readMeetingContext(localStorage, 5 * HOUR)).toEqual({ viaId: "n2", tagIds: ["t1"] })
    expect(readMeetingContext(localStorage, 7 * HOUR)).toBeNull()
  })
})
