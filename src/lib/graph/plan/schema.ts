import { z } from "zod"

import {
  DEFAULT_ANALYSIS_WEIGHTS,
  GOALS,
  MOVE_OUTCOMES,
  PAIR_MOVES,
  REPLY_MEMORY,
  TIE_MOVES,
} from "@/lib/graph/analysis/types"

export const MOVES_PER_WEEK = { min: 1, max: 5, initial: 3 } as const
export const WEEK_DAYS = 7
export const PLAN_HISTORY_LIMIT = 520
export const CONTACT_NOTE_LENGTH = 280

const nodeId = z.string().min(1)
const outcome = z.enum(MOVE_OUTCOMES)
const weight = z.number().finite().min(0)
const amount = z.number().int().nonnegative()
const capital = z.object({ wealth: amount, social: amount, status: amount })
const moveCount = z.number().int().min(0).max(MOVES_PER_WEEK.max)

const MoveSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.enum(TIE_MOVES), personId: nodeId, outcome: outcome.optional() }),
  z.object({
    kind: z.enum(PAIR_MOVES),
    personId: nodeId,
    partnerId: nodeId,
    outcome: outcome.optional(),
  }),
])

const WeekSchema = z.object({
  start: z.iso.date(),
  capital,
  moves: z.array(MoveSchema).max(MOVES_PER_WEEK.max),
  skipped: z.array(nodeId).default([]),
})

const WeekRecordSchema = z.object({
  start: z.iso.date(),
  capital,
  done: moveCount,
  total: moveCount,
})

const ContactSchema = z.object({
  date: z.iso.date(),
  outcome,
  kind: z.enum([...TIE_MOVES, ...PAIR_MOVES]).optional(),
  note: z.string().max(CONTACT_NOTE_LENGTH).optional(),
})

export const PlanSchema = z.object({
  movesPerWeek: z.number().int().min(MOVES_PER_WEEK.min).max(MOVES_PER_WEEK.max),
  weights: z.object({ wealth: weight, social: weight, status: weight }),
  week: WeekSchema.optional(),
  history: z.array(WeekRecordSchema).max(PLAN_HISTORY_LIMIT),
  replies: z.record(nodeId, z.array(ContactSchema).max(REPLY_MEMORY.count)).default({}),
  focus: z
    .union([
      z.object({ personId: nodeId, goal: z.enum(GOALS) }),
      z.object({ tagId: z.string().min(1), goal: z.enum(GOALS) }),
    ])
    .optional(),
})

export type Move = z.infer<typeof MoveSchema>
export type Contact = z.infer<typeof ContactSchema>
export type Week = z.infer<typeof WeekSchema>
export type WeekRecord = z.infer<typeof WeekRecordSchema>
export type Plan = z.infer<typeof PlanSchema>

export function createInitialPlan(): Plan {
  return {
    movesPerWeek: MOVES_PER_WEEK.initial,
    weights: DEFAULT_ANALYSIS_WEIGHTS,
    history: [],
    replies: {},
  }
}
