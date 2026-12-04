import { addDays } from "@/lib/date"
import { createInitialPlan } from "@/lib/graph/plan/schema"
import { GRAPH_SCHEMA_VERSION, ME_NODE_ID } from "@/lib/graph/structure"

import type { GraphData, GraphEdge, GraphNode } from "@/lib/graph/structure"

const SAMPLE_PEOPLE = [
  { name: "nina", x: -270, y: -10, W: 2, S: 3, R: 5, quietDays: 4 },
  { name: "kenji", x: 110, y: -270, W: 4, S: 5, R: 2, quietDays: 40 },
  { name: "amara", x: 320, y: 10, W: 5, S: 4, R: 3, quietDays: 12 },
  { name: "sara", x: -300, y: -190, W: 2, S: 2, R: 4, quietDays: 2 },
  { name: "lucas", x: 390, y: -170, W: 3, S: 3, R: 3, quietDays: 70 },
  { name: "arash", x: -490, y: 30, W: 1, S: 1, R: 1, quietDays: 200 },
  { name: "omar", x: 560, y: 120, W: 5, S: 5, R: 2 },
  { name: "elena", x: -100, y: -320, W: 3, S: 3, R: 5, quietDays: 1 },
  { name: "zoe", x: 330, y: -340, W: 4, S: 5, R: 3 },
  { name: "daniel", x: -330, y: 180, W: 1, S: 1, R: 3, quietDays: 9 },
  { name: "mina", x: 600, y: -260, W: 3, S: 3, R: 4, quietDays: 120 },
] as const

type SampleName = (typeof SAMPLE_PEOPLE)[number]["name"]
type SampleTie = [SampleName | "me", SampleName, GraphEdge["type"], number?, number?]

const SAMPLE_TIES: SampleTie[] = [
  ["me", "nina", 5, 2, 2],
  ["me", "kenji", 3, 2, -1],
  ["me", "amara", 4, 1, 1],
  ["me", "sara", 5, 2, 2],
  ["me", "lucas", 3],
  ["me", "arash", 2, -1, -1],
  ["amara", "omar", 4, 1, 1],
  ["nina", "sara", 3, 1, 1],
  ["me", "elena", 5, 2, 2],
  ["elena", "sara", 3, 1, 1],
  ["kenji", "lucas", 4, 1, 1],
  ["kenji", "zoe", 3],
  ["omar", "zoe", 4, 1, 1],
  ["lucas", "mina", 2],
  ["me", "daniel", 2],
  ["daniel", "arash", 1],
  ["nina", "daniel", 2],
  ["amara", "kenji", 2],
  ["mina", "zoe", 2],
  ["me", "mina", 2],
]

const idOf = (name: SampleName | "me") =>
  name === "me" ? ME_NODE_ID : `n${SAMPLE_PEOPLE.findIndex((person) => person.name === name) + 2}`

export function createSampleGraph(
  labelOf: (name: SampleName | "me") => string,
  today: string,
): GraphData {
  const people = SAMPLE_PEOPLE.map((person) => ({ ...person, id: idOf(person.name) }))
  const nodes: GraphNode[] = [
    { id: ME_NODE_ID, label: labelOf("me"), W: 3, S: 3, R: 3 },
    ...people.map(({ id, name, W, S, R, ...person }) => ({
      id,
      label: labelOf(name),
      W,
      S,
      R,
      ...("quietDays" in person && { lastContact: addDays(today, -person.quietDays) }),
    })),
  ]

  return {
    schemaVersion: GRAPH_SCHEMA_VERSION,
    nodeIdCounter: nodes.length + 1,
    nodes,
    edges: SAMPLE_TIES.map(
      ([source, target, type, sourceToTarget = 0, targetToSource = 0], index) => ({
        id: `e${index + 1}`,
        source: idOf(source),
        target: idOf(target),
        type,
        leverage: { sourceToTarget, targetToSource },
      }),
    ),
    layout: {
      nodes: [{ id: ME_NODE_ID, x: 0, y: 0 }, ...people].map(({ id, x, y }) => ({
        nodeId: id,
        x,
        y,
        vx: 0,
        vy: 0,
      })),
    },
    plan: createInitialPlan(),
  }
}
