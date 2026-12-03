import { getDaysBetween } from "@/lib/date"

import { REPLY_MEMORY } from "./types"

import type { Reply, Stance } from "./types"
import type { GraphEdge } from "@/lib/graph/structure"

export function getStance(replies: Reply[], today: string): Stance | undefined {
  const [last, previous] = replies
    .filter(({ date }) => getDaysBetween(date, today) <= REPLY_MEMORY.days)
    .map(({ outcome }) => outcome)
    .reverse()

  if (last === "warm") return "cooperate"
  if (last !== "cold") return undefined

  return previous === "cold" ? "withdraw" : "forgive"
}

export function isEngaged(tie?: { stance?: Stance }) {
  return tie?.stance !== "withdraw"
}

export function getContinuation(type: GraphEdge["type"], overdue: number) {
  return type / 5 / Math.max(1, overdue)
}
