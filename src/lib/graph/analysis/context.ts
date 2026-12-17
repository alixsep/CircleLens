import { getDaysBetween } from "@/lib/date"
import { ME_NODE_ID } from "@/lib/graph/structure"

import { getContinuation, getStance } from "./strategy"
import {
  ANALYSIS_THRESHOLDS,
  CONTACT_CADENCE_DAYS,
  DEFAULT_ANALYSIS_WEIGHTS,
  GOAL_METRICS,
  GOALS,
} from "./types"

import type { AnalysisWeights, CapitalByGoal, Goal, Reply, Stance } from "./types"
import type { GraphEdge, GraphNode } from "@/lib/graph/structure"

type Step = { nodeId: string; edge: GraphEdge }

type Adjacency = Map<string, Step[]>

export type Tie = {
  edge: GraphEdge
  person: GraphNode
  fit: number
  given: number
  received: number
  cadence: number
  overdue: number
  daysSinceContact?: number
  stance?: Stance
  future: number
  stranded: GraphNode[]
  value: number
}

export type AnalysisContext = {
  weights: AnalysisWeights
  nodeById: Map<string, GraphNode>
  adjacency: Adjacency
  people: GraphNode[]
  fit: Map<string, number>
  ties: Tie[]
  tieByPersonId: Map<string, Tie>
  reach: Map<string, number>
  previousStep: Map<string, Step>
  circleOf: Map<string, string>
}

function normalizeWeights(weights: AnalysisWeights): AnalysisWeights {
  const wealth = Math.max(0, weights.wealth)
  const social = Math.max(0, weights.social)
  const status = Math.max(0, weights.status)
  const sum = wealth + social + status

  if (sum <= 0) return DEFAULT_ANALYSIS_WEIGHTS

  return { wealth: wealth / sum, social: social / sum, status: status / sum }
}

export function getGoalScore(node: GraphNode, goal: Goal) {
  return node[GOAL_METRICS[goal]] / 5
}

function weigh(score: (goal: Goal) => number, weights: AnalysisWeights) {
  return GOALS.reduce((sum, goal) => sum + score(goal) * weights[goal], 0)
}

function getFit(node: GraphNode, weights: AnalysisWeights) {
  return weigh((goal) => getGoalScore(node, goal), weights)
}

function createAdjacency(nodes: GraphNode[], edges: GraphEdge[]) {
  const adjacency: Adjacency = new Map(nodes.map((node) => [node.id, []]))

  for (const edge of edges) {
    adjacency.get(edge.source)?.push({ nodeId: edge.target, edge })
    adjacency.get(edge.target)?.push({ nodeId: edge.source, edge })
  }

  return adjacency
}

function findStranded(adjacency: Adjacency) {
  const order: string[] = []
  const indexOf = new Map<string, number>()
  const low: number[] = []
  const subtrees = new Map<string, [number, number][]>()
  const enter = (id: string) => {
    const index = order.length
    indexOf.set(id, index)
    low.push(index)
    order.push(id)

    return { id, index, next: 0 }
  }
  const stack = [enter(ME_NODE_ID)]

  while (stack.length > 0) {
    const frame = stack[stack.length - 1]
    const neighbor = adjacency.get(frame.id)?.[frame.next]

    if (neighbor) {
      frame.next += 1
      const seen = indexOf.get(neighbor.nodeId)

      if (seen === undefined) stack.push(enter(neighbor.nodeId))
      else low[frame.index] = Math.min(low[frame.index], seen)
      continue
    }

    stack.pop()
    const parent = stack.at(-1)
    if (!parent) continue

    low[parent.index] = Math.min(low[parent.index], low[frame.index])
    if (parent.id !== ME_NODE_ID && low[frame.index] >= parent.index) {
      subtrees.set(parent.id, [...(subtrees.get(parent.id) ?? []), [frame.index, order.length]])
    }
  }

  return (personId: string) =>
    (subtrees.get(personId) ?? []).flatMap(([start, end]) => order.slice(start, end))
}

function getFeeling(edge: GraphEdge, fromId: string) {
  return edge.source === fromId ? edge.leverage.sourceToTarget : edge.leverage.targetToSource
}

function getStepReach(fromId: string, { nodeId, edge }: Step) {
  const strength = edge.type / 5

  return fromId === ME_NODE_ID
    ? strength * (1 + getFeeling(edge, nodeId) * ANALYSIS_THRESHOLDS.warmth)
    : strength * ANALYSIS_THRESHOLDS.indirectDecay
}

type RouteSearch = {
  from?: readonly string[]
  stopAt?: ReadonlySet<string>
  weigh?: (nodeId: string) => number
}

export function getWarmestRoutes(
  adjacency: Adjacency,
  { from = [ME_NODE_ID], stopAt = new Set(), weigh = () => 1 }: RouteSearch = {},
) {
  const reach = new Map<string, number>()
  const previousStep = new Map<string, Step>()
  const pending = new Map(from.map((id) => [id, weigh(id)]))

  while (pending.size > 0) {
    const [current, currentReach] = [...pending].reduce((best, entry) =>
      entry[1] > best[1] ? entry : best,
    )
    pending.delete(current)
    reach.set(current, currentReach)
    if (stopAt.has(current)) continue

    for (const step of adjacency.get(current) ?? []) {
      if (reach.has(step.nodeId) || step.nodeId === ME_NODE_ID) continue

      const stepReach = currentReach * getStepReach(current, step) * weigh(step.nodeId)
      const best = pending.get(step.nodeId) ?? 0
      const previous = previousStep.get(step.nodeId)
      if (stepReach < best || (stepReach === best && previous && previous.nodeId < current)) {
        continue
      }

      pending.set(step.nodeId, stepReach)
      previousStep.set(step.nodeId, { nodeId: current, edge: step.edge })
    }
  }

  return { reach, previousStep }
}

function getContribution({ fit, reach }: Pick<AnalysisContext, "fit" | "reach">, id: string) {
  return (fit.get(id) ?? 0) * (reach.get(id) ?? 0)
}

function createTies(
  network: Pick<AnalysisContext, "nodeById" | "adjacency" | "fit" | "reach">,
  replies: Record<string, Reply[]>,
  today: string,
): Tie[] {
  const { nodeById, adjacency, fit } = network
  const strandedBy = findStranded(adjacency)

  return (adjacency.get(ME_NODE_ID) ?? []).flatMap(({ nodeId, edge }) => {
    const person = nodeById.get(nodeId)
    if (!person) return []

    const strandedIds = strandedBy(nodeId)
    const daysSinceContact = person.lastContact
      ? getDaysBetween(person.lastContact, today)
      : undefined
    const cadence = person.cadence ?? CONTACT_CADENCE_DAYS[edge.type]
    const overdue = (daysSinceContact ?? cadence) / cadence

    return {
      edge,
      person,
      cadence,
      fit: fit.get(nodeId) ?? 0,
      given: getFeeling(edge, ME_NODE_ID),
      received: getFeeling(edge, nodeId),
      overdue,
      daysSinceContact,
      stance: getStance(replies[nodeId] ?? [], today),
      future: getContinuation(edge.type, overdue),
      stranded: strandedIds.flatMap((id) => nodeById.get(id) ?? []),
      value: [nodeId, ...strandedIds].reduce((sum, id) => sum + getContribution(network, id), 0),
    }
  })
}

function getCircles(people: GraphNode[], adjacency: Adjacency) {
  const circleOf = new Map<string, string>()

  for (const person of people) {
    if (circleOf.has(person.id)) continue

    const circle = [person.id]
    circleOf.set(person.id, person.id)

    for (let index = 0; index < circle.length; index += 1) {
      for (const { nodeId } of adjacency.get(circle[index]) ?? []) {
        if (nodeId === ME_NODE_ID || circleOf.has(nodeId)) continue

        circleOf.set(nodeId, person.id)
        circle.push(nodeId)
      }
    }
  }

  return circleOf
}

export function createAnalysisContext(
  nodes: GraphNode[],
  edges: GraphEdge[],
  weights: AnalysisWeights,
  today: string,
  replies: Record<string, Reply[]> = {},
): AnalysisContext {
  const normalizedWeights = normalizeWeights(weights)
  const nodeById = new Map(nodes.map((node) => [node.id, node]))
  const adjacency = createAdjacency(nodes, edges)
  const people = nodes.filter((node) => node.id !== ME_NODE_ID)
  const fit = new Map(people.map((person) => [person.id, getFit(person, normalizedWeights)]))
  const { reach, previousStep } = getWarmestRoutes(adjacency)
  const ties = createTies({ nodeById, adjacency, fit, reach }, replies, today)

  return {
    weights: normalizedWeights,
    nodeById,
    adjacency,
    people,
    fit,
    ties,
    tieByPersonId: new Map(ties.map((tie) => [tie.person.id, tie])),
    reach,
    previousStep,
    circleOf: getCircles(people, adjacency),
  }
}

export function findEdge({ adjacency }: AnalysisContext, fromId: string, toId: string) {
  return adjacency.get(fromId)?.find(({ nodeId }) => nodeId === toId)?.edge
}

export function getPathFromSelf({ previousStep }: AnalysisContext, targetId: string) {
  const nodeIds = [targetId]
  const edgeIds: string[] = []
  let step = previousStep.get(targetId)

  while (step) {
    nodeIds.unshift(step.nodeId)
    edgeIds.unshift(step.edge.id)
    step = previousStep.get(step.nodeId)
  }

  return { nodeIds, edgeIds }
}

export function toCapital(value: number) {
  return Math.round(value * 100)
}

export function getCapitalByGoal({ people, reach }: AnalysisContext): CapitalByGoal {
  const total = (goal: Goal) =>
    toCapital(
      people.reduce(
        (sum, person) => sum + getGoalScore(person, goal) * (reach.get(person.id) ?? 0),
        0,
      ),
    )

  return { wealth: total("wealth"), social: total("social"), status: total("status") }
}

export function weighCapital(capital: CapitalByGoal, weights: AnalysisWeights) {
  return Math.round(weigh((goal) => capital[goal], normalizeWeights(weights)))
}

export function getNetworkCapital(context: AnalysisContext) {
  return weighCapital(getCapitalByGoal(context), context.weights)
}

export function getReachThrough({ reach }: AnalysisContext, fromId: string, step: Step) {
  return (reach.get(fromId) ?? 0) * getStepReach(fromId, step)
}

export function getFitPercent({ fit }: AnalysisContext, personId: string) {
  return Math.round((fit.get(personId) ?? 0) * 100)
}

type Person = Pick<GraphNode, "id" | "label">

export function rankBy<T>(items: T[], score: (item: T) => number, personOf: (item: T) => Person) {
  return [...items].sort((a, b) => {
    const [first, second] = [personOf(a), personOf(b)]

    return (
      score(b) - score(a) ||
      first.label.localeCompare(second.label) ||
      first.id.localeCompare(second.id)
    )
  })
}

export function rankPeople<T extends Person>(people: T[], score: (person: T) => number) {
  return rankBy(people, score, (person) => person)
}
