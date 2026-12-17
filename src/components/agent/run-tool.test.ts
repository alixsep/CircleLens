import { beforeEach, describe, expect, it, vi } from "vitest"

import { runTool } from "@/components/agent/run-tool"
import { toIsoDate } from "@/lib/date"
import { createSampleGraph } from "@/lib/graph/sample"
import { hydrateRuntimeNodes, ME_NODE_ID } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"

import type { AgentUi } from "@/components/agent/run-tool"

const initialState = useGraphStore.getState()
const store = () => useGraphStore.getState()
const person = (label: string) => store().nodes.find((node) => node.label === label)!
let nextId = 0

function createUi(approved = true): AgentUi {
  return {
    phrases: {
      move: ({ kind, person }) => ({ title: `${kind} ${person}`, why: "", advice: "" }),
      finding: ({ message }) => message,
    },
    approve: vi.fn(async () => approved),
    report: vi.fn(),
  }
}

async function call(name: string, input: unknown = {}, ui = createUi()) {
  return runTool({ type: "call", id: nextId++, name, input }, ui)
}

describe("runTool", () => {
  beforeEach(() => {
    useGraphStore.setState(initialState, true)
    const graph = createSampleGraph((name) => name, toIsoDate(new Date()))
    useGraphStore.setState({ ...graph, nodes: hydrateRuntimeNodes(graph), access: "open" })
  })

  it("explains what went wrong instead of changing anything", async () => {
    expect(await call("rename_everyone")).toMatchObject({
      type: "error",
      message: expect.stringContaining("no tool"),
    })
    expect(await call("log_contact", { personId: "n2", outcome: "great" })).toMatchObject({
      type: "error",
      message: expect.stringContaining("outcome"),
    })

    useGraphStore.setState({ access: "locked" })
    expect(await call("list_people")).toMatchObject({
      type: "error",
      message: expect.stringContaining("locked"),
    })
  })

  it("adds a person with new tags as one step the user can undo", async () => {
    const ui = createUi()
    const before = { nodes: store().nodes.length, past: store().past.length }

    const result = await call(
      "add_person",
      { name: "Sara", introducedById: person("mina").id, tags: ["Stripe", "Climbing"] },
      ui,
    )

    expect(result).toMatchObject({ type: "result", value: { person: { name: "Sara" } } })
    expect(person("Sara").tags).toHaveLength(2)
    expect(store().tags.map((tag) => tag.name)).toEqual(["Stripe", "Climbing"])
    expect(store().past).toHaveLength(before.past + 1)

    const [[name, touched, checkpoint]] = vi.mocked(ui.report).mock.calls
    expect([name, touched.person.name]).toEqual(["add_person", "Sara"])
    expect(store().undoTo(checkpoint!)).toBe(true)
    expect(store().nodes).toHaveLength(before.nodes)
    expect(store().tags).toEqual([])
  })

  it("records feelings from each side of a tie", async () => {
    const mina = person("mina")

    await call("update_tie", {
      personId: mina.id,
      otherId: ME_NODE_ID,
      strength: 4,
      personFeels: 2,
      otherFeels: -1,
    })

    const reading = await call("get_person", { personId: mina.id })
    expect(reading).toMatchObject({
      type: "result",
      value: {
        ties: expect.arrayContaining([
          { person: { id: ME_NODE_ID, name: "me" }, strength: 4, personFeels: 2, otherFeels: -1 },
        ]),
      },
    })
  })

  it("deletes only after the user approves", async () => {
    const { id } = person("mina")

    expect(await call("delete_person", { personId: id }, createUi(false))).toMatchObject({
      type: "error",
      message: expect.stringContaining("declined"),
    })
    expect(store().nodes.some((node) => node.id === id)).toBe(true)

    expect(await call("delete_person", { personId: id })).toMatchObject({ type: "result" })
    expect(store().nodes.some((node) => node.id === id)).toBe(false)
  })

  it("reads this week's plan in the app's own words", async () => {
    store().syncPlan(toIsoDate(new Date()))

    const overview = await call("get_overview")

    expect(overview).toMatchObject({
      type: "result",
      value: { user: { id: ME_NODE_ID }, week: { moves: expect.any(Array) } },
    })
    const { moves } = (
      overview as { value: { week: { moves: { index: number; title: string }[] } } }
    ).value.week
    expect(moves.length).toBeGreaterThan(0)
    expect(moves[0]).toMatchObject({ index: 0, title: expect.any(String) })
  })
})
