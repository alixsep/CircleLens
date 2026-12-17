import { describe, expect, it } from "vitest"

import { addDays } from "@/lib/date"
import { getMovePeople, weighCapital } from "@/lib/graph/analysis"
import {
  createInitialPlan,
  forgetContact,
  forgetPerson,
  getCapitalTrend,
  getDuePeople,
  getFollowUps,
  getStreak,
  logContact,
  replanWeek,
  resolveMove,
  revisePlan,
  skipMove,
  syncPlan,
} from "@/lib/graph/plan"

import type { MoveOutcome } from "@/lib/graph/analysis"
import type { Plan, WeekRecord } from "@/lib/graph/plan"
import type { GraphEdge, GraphNode } from "@/lib/graph/structure"

const START = "2026-06-01"
const NO_CAPITAL = { wealth: 0, social: 0, status: 0 }

function node(id: string, label: string, data: Partial<GraphNode> = {}): GraphNode {
  return { id, label, W: 0, R: 0, S: 0, ...data }
}

function edge(id: string, source: string, target: string, type: GraphEdge["type"]): GraphEdge {
  return { id, source, target, type, leverage: { sourceToTarget: 0, targetToSource: 0 } }
}

const network = {
  nodes: [
    node("n1", "Me"),
    node("n2", "Ana", { W: 5, R: 5, S: 5 }),
    node("n3", "Ben", { W: 4, R: 4, S: 4 }),
    node("n4", "Cy", { W: 4, R: 4, S: 4 }),
    node("n5", "Dee", { W: 3, R: 3, S: 3 }),
  ],
  edges: [
    edge("e1", "n1", "n2", 4),
    edge("e2", "n1", "n3", 3),
    edge("e3", "n2", "n4", 4),
    edge("e4", "n1", "n5", 1),
  ],
}

function record(start: string, done: number, total = 3): WeekRecord {
  return { start, capital: { wealth: 10, social: 10, status: 10 }, done, total }
}

function openPlan(): Plan & { week: NonNullable<Plan["week"]> } {
  const plan = syncPlan(createInitialPlan(), network, START)
  if (!plan.week) throw new Error("Expected an open week")

  return { ...plan, week: plan.week }
}

describe("syncPlan", () => {
  it("opens the first week today and fills it with the chosen number of moves", () => {
    const plan = openPlan()

    expect(plan.week.start).toBe(START)
    expect(weighCapital(plan.week.capital, plan.weights)).toBeGreaterThan(0)
    expect(plan.week.moves).toHaveLength(3)
    expect(syncPlan(plan, network, "2026-06-07")).toBe(plan)
  })

  it("closes the week seven days after it opened and keeps the original rhythm", () => {
    const plan = openPlan()
    const next = syncPlan(plan, network, "2026-06-09")

    expect(next.history).toEqual([{ start: START, capital: plan.week.capital, done: 0, total: 3 }])
    expect(next.week?.start).toBe("2026-06-08")
    expect(next.week?.moves).toHaveLength(3)
  })

  it("adds nothing more to a week once every move in it is done", () => {
    const plan = openPlan()
    const finished = {
      ...plan,
      week: {
        ...plan.week,
        moves: [{ kind: "keep" as const, personId: "n2", outcome: "warm" as const }],
      },
    }

    expect(syncPlan(finished, network, "2026-06-05")).toBe(finished)
  })

  it("replaces a planned move once the tie behind it is gone", () => {
    const resolved = resolveMove(openPlan(), network, 0, "warm", START)
    if (!resolved) throw new Error("Expected a resolved move")

    const benForEve = {
      nodes: [...resolved.nodes, node("n6", "Eve", { W: 5, R: 5, S: 5 })],
      edges: [...resolved.edges.filter(({ id }) => id !== "e2"), edge("e5", "n1", "n6", 2)],
    }
    const next = syncPlan(resolved.plan, benForEve, START)

    expect(next.week?.moves[0]).toEqual({ kind: "keep", personId: "n2", outcome: "warm" })
    expect(next.week?.moves).toHaveLength(3)
    expect(next.week?.moves.flatMap(getMovePeople)).toEqual(["n2", "n5", "n6"])
  })

  it("skips straight to the current week and records the weeks missed", () => {
    const next = syncPlan(openPlan(), network, "2026-06-25")

    expect(next.week?.start).toBe("2026-06-22")
    expect(next.history.map(({ start, done, total }) => [start, done, total])).toEqual([
      [START, 0, 3],
      ["2026-06-08", 0, 3],
      ["2026-06-15", 0, 3],
    ])
    expect(next.history[2].capital).toEqual(next.history[0].capital)
  })
})

describe("revisePlan", () => {
  it("weighs past weeks by the new goals and restores them when the goals change back", () => {
    const pastWeek = { ...record("2026-05-25", 3), capital: { wealth: 30, social: 0, status: 60 } }
    const plan = { ...openPlan(), history: [pastWeek] }
    const statusFirst = revisePlan(
      plan,
      network,
      { weights: { wealth: 0, social: 0, status: 1 } },
      START,
    )
    const restored = revisePlan(statusFirst, network, { weights: plan.weights }, START)

    expect(getCapitalTrend(statusFirst, 0, 2)).toEqual([60, 0])
    expect(getCapitalTrend(restored, 0, 2)).toEqual([30, 0])
    expect(restored.history).toEqual(plan.history)
    expect(restored.week?.capital).toEqual(plan.week.capital)
  })

  it("leads the week with the next step toward a focus and lets it go when focus ends", () => {
    const fresh = {
      ...network,
      nodes: network.nodes.map((person) => ({ ...person, lastContact: START })),
    }
    const plan = syncPlan(createInitialPlan(), fresh, START)
    const focused = revisePlan(plan, fresh, { focus: { personId: "n4", goal: "wealth" } }, START)
    const unfocused = revisePlan(focused, fresh, { focus: undefined }, START)

    expect(focused.week?.moves[0]).toEqual({ kind: "introduce", personId: "n4", partnerId: "n2" })
    expect(unfocused.focus).toBeUndefined()
    expect(unfocused.week?.moves).toEqual(plan.week?.moves)
  })
})

describe("resolveMove", () => {
  it("logs the contact and records how the person responded", () => {
    const plan = openPlan()
    const index = plan.week.moves.findIndex((move) => move.kind === "keep")
    const resolved = resolveMove(plan, network, index, "warm", "2026-06-03")

    expect(resolved?.plan.week?.moves[index].outcome).toBe("warm")
    expect(resolved?.nodes.find((person) => person.id === "n2")?.lastContact).toBe("2026-06-03")
    expect(resolved?.edges.find((tie) => tie.id === "e1")?.leverage.targetToSource).toBe(1)
    expect(resolved?.plan.replies).toEqual({
      n2: [{ date: "2026-06-03", outcome: "warm", kind: "keep" }],
    })
    expect(resolved && resolveMove(resolved.plan, resolved, index, "cold", "2026-06-03")).toBeNull()
  })

  it("adds the new tie after an introduction and remembers only the new person's reply", () => {
    const plan: Plan = {
      ...createInitialPlan(),
      week: {
        start: START,
        capital: NO_CAPITAL,
        moves: [{ kind: "introduce", personId: "n4", partnerId: "n2" }],
        skipped: [],
      },
    }

    const resolved = resolveMove(plan, network, 0, "neutral", START)

    expect(resolved?.edges.at(-1)).toMatchObject({ id: "e5", source: "n1", target: "n4", type: 1 })
    expect(resolved?.plan.replies).toEqual({
      n4: [{ date: START, outcome: "neutral", kind: "introduce" }],
    })
  })

  it("keeps each person's contacts in date order and moves their last contact forward", () => {
    const coffee = { date: "2026-05-20", outcome: "warm" as const, note: "Coffee" }
    const call = { date: "2026-05-10", outcome: "cold" as const }
    const logged = logContact(createInitialPlan(), network.nodes, "n2", coffee)
    const backdated = logContact(logged.plan, logged.nodes, "n2", call)

    expect(backdated.plan.replies).toEqual({ n2: [call, coffee] })
    expect(backdated.nodes.find((person) => person.id === "n2")?.lastContact).toBe("2026-05-20")
    expect(forgetContact(backdated.plan, "n2", coffee).replies).toEqual({ n2: [call] })
    expect(forgetContact(logged.plan, "n2", coffee).replies).toEqual({})
  })

  it("connects a brokered pair without holding a cold meeting against either of them", () => {
    const broker = (outcome: MoveOutcome) =>
      resolveMove(
        {
          ...createInitialPlan(),
          week: {
            start: START,
            capital: NO_CAPITAL,
            moves: [{ kind: "broker", personId: "n2", partnerId: "n3" }],
            skipped: [],
          },
        },
        network,
        0,
        outcome,
        START,
      )
    const feelingsTowardMe = (edges: GraphEdge[] = []) =>
      edges.filter((tie) => tie.source === "n1").map((tie) => tie.leverage.targetToSource)

    expect(broker("cold")?.plan.replies).toEqual({})
    expect(broker("cold")?.edges).toEqual([...network.edges, edge("e5", "n2", "n3", 1)])
    expect(feelingsTowardMe(broker("cold")?.edges)).toEqual([0, 0, 0])
    expect(feelingsTowardMe(broker("warm")?.edges)).toEqual([1, 1, 0])
  })

  it("spaces favours out and spends goodwill on asks", () => {
    const ben = { ...network.edges[0], leverage: { sourceToTarget: 0, targetToSource: 1 } }
    let current = { nodes: network.nodes.slice(0, 2), edges: [ben] }
    let plan: Plan = { ...createInitialPlan(), movesPerWeek: 1 }
    const kinds: (string | null)[] = []

    for (let week = 0; week < 7; week += 1) {
      plan = syncPlan(plan, current, addDays(START, week * 7))
      const resolved = resolveMove(plan, current, 0, "warm", addDays(START, week * 7))

      kinds.push(plan.week?.moves[0]?.kind ?? null)
      if (resolved) {
        plan = resolved.plan
        current = { nodes: resolved.nodes, edges: resolved.edges }
      }
    }

    expect(kinds).toEqual(["keep", null, "ask", null, "ask", null, "give"])
  })

  it("lowers a tie to acquaintance when you let go", () => {
    const plan: Plan = {
      ...createInitialPlan(),
      week: {
        start: START,
        capital: NO_CAPITAL,
        moves: [{ kind: "letGo", personId: "n3" }],
        skipped: [],
      },
    }
    const resolved = resolveMove(plan, network, 0, "neutral", START)

    expect(resolved?.edges.find((tie) => tie.id === "e2")?.type).toBe(1)
    expect(resolved?.nodes.find((person) => person.id === "n3")?.lastContact).toBeUndefined()
    expect(resolved?.plan.replies).toEqual({})
  })
})

describe("skipMove", () => {
  it("swaps in another move and keeps the skipped people out for the week", () => {
    const wider = {
      nodes: [...network.nodes, node("n6", "Eve", { W: 5, R: 5, S: 5 })],
      edges: [...network.edges, edge("e5", "n1", "n6", 2)],
    }
    const plan = openPlan()
    const [skipped] = plan.week.moves
    const next = skipMove(plan, wider, 0, START)

    expect(next.week?.moves).toHaveLength(plan.week.moves.length)
    expect(next.week?.skipped).toEqual(getMovePeople(skipped))
    expect(next.week?.moves.flatMap(getMovePeople)).not.toContain(skipped.personId)

    const replanned = replanWeek({ ...next, movesPerWeek: 5 }, wider, START)

    expect(replanned.week?.moves.flatMap(getMovePeople)).not.toContain(skipped.personId)
  })

  it("always lets you turn down stepping back from someone", () => {
    const pair = { nodes: [network.nodes[0], network.nodes[2]], edges: [network.edges[1]] }
    const plan: Plan = {
      ...createInitialPlan(),
      week: {
        start: START,
        capital: NO_CAPITAL,
        moves: [{ kind: "letGo", personId: "n3" }],
        skipped: [],
      },
    }

    expect(skipMove(plan, pair, 0, START).week).toMatchObject({ moves: [], skipped: ["n3"] })
  })
})

describe("weekly plan edits", () => {
  it("keeps completed moves when the plan is resized", () => {
    const plan = openPlan()
    const resolved = resolveMove(plan, network, 0, "warm", START)
    if (!resolved) throw new Error("Expected a resolved move")

    const resized = replanWeek({ ...resolved.plan, movesPerWeek: 1 }, resolved, START)

    expect(resized.week?.moves).toEqual([resolved.plan.week?.moves[0]])
  })

  it("forgets the moves, replies and focus of a deleted person", () => {
    const plan = openPlan()
    const { personId } = plan.week.moves[0]
    const forgotten = forgetPerson(
      { ...plan, replies: { [personId]: [{ date: START, outcome: "warm" }] } },
      personId,
    )

    expect(forgotten.week?.moves).toHaveLength(2)
    expect(forgotten.replies).toEqual({})
    expect(forgetPerson(forgotten, "missing")).toBe(forgotten)
    expect(
      forgetPerson({ ...plan, focus: { personId, goal: "status" } }, personId).focus,
    ).toBeUndefined()
  })
})

describe("getDuePeople", () => {
  it("lists only people with a rhythm who are due, never-logged and most overdue first", () => {
    const people = [
      node("n2", "Ana", { cadence: 7, lastContact: "2026-05-20" }),
      node("n3", "Ben", { cadence: 7, lastContact: "2026-05-28" }),
      node("n4", "Cy", { cadence: 30 }),
      node("n5", "Dee", { cadence: 14, lastContact: "2026-05-18" }),
      node("n6", "Eve", { lastContact: "2025-01-01" }),
    ]

    expect(getDuePeople(people, START).map(({ person, overdue }) => [person.id, overdue])).toEqual([
      ["n4", Infinity],
      ["n2", 5],
      ["n5", 0],
    ])
  })
})

describe("getFollowUps", () => {
  it("asks for a follow-up the day after meeting, for a week, longest waiting first", () => {
    const people = [
      node("n2", "Ana", { followUp: START }),
      node("n3", "Ben", { followUp: addDays(START, -3) }),
      node("n4", "Cy", { followUp: addDays(START, 1) }),
      node("n5", "Dee", { followUp: addDays(START, -7) }),
    ]

    expect(
      getFollowUps(people, START).map(({ person, metDaysAgo }) => [person.id, metDaysAgo]),
    ).toEqual([
      ["n3", 4],
      ["n2", 1],
    ])
  })

  it("is settled by any contact you log with them", () => {
    const { nodes } = logContact(
      createInitialPlan(),
      [node("n2", "Ana", { followUp: START })],
      "n2",
      {
        date: addDays(START, -1),
        outcome: "warm",
      },
    )

    expect(getFollowUps(nodes, START)).toEqual([])
  })
})

describe("progress", () => {
  it("counts consecutive completed weeks and breaks on gaps", () => {
    const week = {
      start: "2026-06-15",
      capital: NO_CAPITAL,
      moves: [{ kind: "keep" as const, personId: "n2", outcome: "warm" as const }],
      skipped: [],
    }
    const history = [record("2026-05-25", 3), record("2026-06-01", 3), record("2026-06-08", 3)]

    expect(getStreak({ ...createInitialPlan(), week, history })).toBe(4)
    expect(getStreak({ ...createInitialPlan(), week: { ...week, moves: [] }, history })).toBe(3)
    expect(getStreak({ ...createInitialPlan(), week, history: [record("2026-06-01", 3)] })).toBe(1)
  })

  it("keeps the streak through weeks with nothing to do", () => {
    const week = { start: "2026-06-15", capital: NO_CAPITAL, moves: [], skipped: [] }
    const history = [record("2026-05-25", 3), record("2026-06-01", 0, 0), record("2026-06-08", 3)]

    expect(getStreak({ ...createInitialPlan(), week, history })).toBe(2)
  })
})
