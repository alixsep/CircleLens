import { describe, expect, it } from "vitest"

import { createTag, findTag, getTagSpotlight, keepKnownTags, TAG_LIMITS } from "@/lib/graph/tags"

import type { GraphEdge, GraphNode } from "@/lib/graph/structure"
import type { Tag } from "@/lib/graph/tags"

const tag = (id: string, name: string, color: Tag["color"]): Tag => ({ id, name, color })

describe("tags", () => {
  it("names new tags after the highest id and picks a color nobody uses yet", () => {
    const tags = [tag("t1", "DJ", "coral"), tag("t4", "Organizer", "amber")]

    expect(createTag(tags, "  Promoter ")).toEqual({ id: "t5", name: "Promoter", color: "lime" })
    expect(createTag(tags, "   ")).toBeNull()
    expect(findTag(tags, "organizer")?.id).toBe("t4")

    const full = Array.from({ length: TAG_LIMITS.tags }, (_, index) =>
      tag(`t${index + 1}`, `Tag ${index}`, "sky"),
    )
    expect(createTag(full, "One more")).toBeNull()
  })

  it("keeps only known tags, once each, up to the per-person limit", () => {
    const tags = Array.from({ length: 10 }, (_, index) => tag(`t${index}`, `${index}`, "sky"))
    const chosen = ["t1", "t1", "gone", ...tags.map(({ id }) => id)]

    expect(keepKnownTags(tags, chosen)).toEqual(["t1", "t0", "t2", "t3", "t4", "t5", "t6", "t7"])
  })

  it("lights the tagged people and the ties between them", () => {
    const nodes = [
      { id: "n1", tags: ["t1"] },
      { id: "n2", tags: ["t1", "t2"] },
      { id: "n3" },
    ] as GraphNode[]
    const edges = [
      { id: "e1", source: "n1", target: "n2" },
      { id: "e2", source: "n2", target: "n3" },
    ] as GraphEdge[]

    expect(getTagSpotlight(nodes, edges, "t1")).toEqual({
      nodeIds: new Set(["n1", "n2"]),
      edgeIds: new Set(["e1"]),
    })
    expect(getTagSpotlight(nodes, edges, "t9")).toBeNull()
  })
})
