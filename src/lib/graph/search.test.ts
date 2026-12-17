import { describe, expect, it } from "vitest"

import { searchPeople } from "@/lib/graph/search"

import type { Plan } from "@/lib/graph/plan"
import type { GraphNode } from "@/lib/graph/structure"

const person = (id: string, label: string, note?: string, tags?: string[]): GraphNode => ({
  id,
  label,
  W: 0,
  S: 0,
  R: 0,
  note,
  tags,
})

const people = [
  person("n2", "Zoé Laurent", "Runs a fintech startup in Lyon"),
  person("n3", "Ana Fintech"),
  person("n4", "Fintech Fund"),
  person("n5", "علی", "مدیر شرکت ولي"),
  person("n6", "Mina", "Prefers mornings.\n\nAsked about the   fintech job"),
  person("n7", "Reza", undefined, ["t1"]),
]

const tags = [{ id: "t1", name: "Fintech founders", color: "teal" as const }]

const replies: Plan["replies"] = {
  n4: [{ date: "2026-05-01", outcome: "warm", note: "Coffee about fintech" }],
  n6: [
    { date: "2026-05-01", outcome: "warm", note: "Older lunch" },
    { date: "2026-05-20", outcome: "warm", note: "Lunch near the office" },
  ],
}

const search = (query: string) =>
  searchPeople(people, { replies, tags }, query).map(({ person, field, excerpt }) => ({
    id: person.id,
    field,
    excerpt,
  }))

describe("searchPeople", () => {
  it("ranks names that start with the query, then other names, tags, notes and history", () => {
    expect(search("fintech").map(({ id, field }) => [id, field])).toEqual([
      ["n4", "name"],
      ["n3", "name"],
      ["n7", "tag"],
      ["n6", "note"],
      ["n2", "note"],
    ])
    expect(search("lunch")).toEqual([
      {
        id: "n6",
        field: "history",
        excerpt: { before: "", match: "Lunch", after: " near the office" },
      },
    ])
  })

  it("ignores case, accents, Arabic letter variants and joiners, and quotes the original text", () => {
    expect(search("ZOE")[0].id).toBe("n2")
    expect(search("ولی")).toEqual([
      { id: "n5", field: "note", excerpt: { before: "مدیر شرکت ", match: "ولي", after: "" } },
    ])
    expect(search("about the fintech")[0].excerpt).toEqual({
      before: "…mornings. Asked ",
      match: "about the fintech",
      after: " job",
    })
  })

  it("finds nothing for a blank query", () => {
    expect(search("   ")).toEqual([])
  })
})
