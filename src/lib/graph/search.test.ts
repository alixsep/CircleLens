import { describe, expect, it } from "vitest"

import { SEARCH_RESULT_LIMIT, searchPeople } from "@/lib/graph/search"

const person = (label: string) => ({ id: label, label, W: 0, S: 0, R: 0 })

describe("searchPeople", () => {
  it("ignores case and accents and ranks names that start with the query first", () => {
    const people = ["Marie", "Ana Mar", "Zoé", "Tom"].map(person)

    expect(searchPeople(people, "mar").map(({ label }) => label)).toEqual(["Marie", "Ana Mar"])
    expect(searchPeople(people, "ZOE").map(({ label }) => label)).toEqual(["Zoé"])
  })

  it("finds nobody for a blank query and caps long result lists", () => {
    const people = Array.from({ length: 10 }, (_, index) => person(`Sam ${index}`))

    expect(searchPeople(people, "  ")).toEqual([])
    expect(searchPeople(people, "sam")).toHaveLength(SEARCH_RESULT_LIMIT)
  })
})
