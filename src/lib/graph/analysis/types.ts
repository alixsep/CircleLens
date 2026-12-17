export const MOVE_OUTCOMES = ["warm", "neutral", "cold"] as const

export type MoveOutcome = (typeof MOVE_OUTCOMES)[number]
export type Reply = { date: string; outcome: MoveOutcome }
export type Stance = "cooperate" | "forgive" | "withdraw"

export const TIE_MOVES = ["keep", "give", "ask", "revive", "letGo"] as const
export const PAIR_MOVES = ["introduce", "broker"] as const

export type MoveKind = (typeof TIE_MOVES)[number] | (typeof PAIR_MOVES)[number]

export type PlannedMove =
  | { kind: (typeof TIE_MOVES)[number]; personId: string }
  | { kind: (typeof PAIR_MOVES)[number]; personId: string; partnerId: string }

export const MOVE_CATEGORY = {
  keep: "keep",
  give: "invest",
  ask: "invest",
  revive: "reach",
  introduce: "reach",
  broker: "reach",
  letGo: "letGo",
} as const satisfies Record<MoveKind, string>

export type MoveCategory = (typeof MOVE_CATEGORY)[MoveKind]

export const MOVE_CATEGORIES = [
  "keep",
  "invest",
  "reach",
  "letGo",
] as const satisfies MoveCategory[]

export const LENS_KINDS = [
  "goalFit",
  "warmPath",
  "bridgeRisk",
  "reciprocityGap",
  "dormantTie",
  "coverage",
] as const

export type LensKind = (typeof LENS_KINDS)[number]

export type HighlightPattern = "straight" | "wave" | "zigzag"
type HighlightStyle = { color: string; pattern: HighlightPattern }

export const LENS_STYLES = {
  goalFit: { color: "#e6398a", pattern: "straight" },
  warmPath: { color: "#22d3ee", pattern: "wave" },
  bridgeRisk: { color: "#f59e0b", pattern: "zigzag" },
  reciprocityGap: { color: "#a78bfa", pattern: "wave" },
  dormantTie: { color: "#94a3b8", pattern: "straight" },
  coverage: { color: "#34d399", pattern: "zigzag" },
} as const satisfies Record<LensKind, HighlightStyle>

export const CATEGORY_STYLES = {
  keep: { color: "#22d3ee", pattern: "straight" },
  invest: { color: "#a78bfa", pattern: "wave" },
  reach: { color: "#f59e0b", pattern: "zigzag" },
  letGo: { color: "#94a3b8", pattern: "straight" },
} as const satisfies Record<MoveCategory, HighlightStyle>

export const LENS_FINDING_LIMIT = 5
export const MOVE_FACT_LIMIT = 3
export const REPLY_MEMORY = { count: 60, days: 180 } as const

export const CONTACT_CADENCE_DAYS = {
  1: 180,
  2: 90,
  3: 45,
  4: 21,
  5: 10,
} as const

export const CADENCES = {
  weekly: 7,
  biweekly: 14,
  monthly: 30,
  quarterly: 90,
  halfYearly: 180,
  yearly: 365,
} as const

export const CADENCE_RANGE = { min: 1, max: 365 } as const

export const ANALYSIS_THRESHOLDS = {
  highFit: 0.5,
  lowFit: 0.3,
  closeTie: 3,
  keepDue: 0.75,
  investDue: 0.5,
  indirectDecay: 0.5,
  warmth: 0.25,
  shadow: 0.4,
  standing: 0.5,
  overlap: 0.25,
} as const

export const GOALS = ["wealth", "social", "status"] as const

export type Goal = (typeof GOALS)[number]
export type FocusTarget = { personId: string } | { tagId: string }
export type Focus = FocusTarget & { goal: Goal }
export type Aim = Goal | "warmUp"

export function getFocusKey(target: FocusTarget) {
  return "personId" in target ? target.personId : `#${target.tagId}`
}

export function isFocusedOn(focus: Focus | undefined, target: FocusTarget) {
  return focus !== undefined && getFocusKey(focus) === getFocusKey(target)
}

export const GOAL_METRICS = {
  wealth: "W",
  social: "R",
  status: "S",
} as const satisfies Record<Goal, "W" | "R" | "S">

export const ROUTE_LIMIT = 5
export type AnalysisWeights = Record<Goal, number>
export type CapitalByGoal = Record<Goal, number>

export const DEFAULT_ANALYSIS_WEIGHTS: AnalysisWeights = {
  wealth: 1 / 3,
  social: 1 / 3,
  status: 1 / 3,
}

export type MoveFact =
  | { key: "fit" | "worth" | "quiet" | "onlyRoute" | "every"; value: number }
  | { key: "via" | "toward"; value: string }
  | {
      key:
        | "unlogged"
        | "theyValueYou"
        | "youValueThem"
        | "separateCircles"
        | "negative"
        | "reciprocated"
        | "secondChance"
        | "coldTwice"
    }

export type AnalysisHighlight = HighlightStyle & {
  nodeIds: string[]
  edgeIds: string[]
  spotlight?: boolean
}

type LensMessage =
  | "goalFit.direct"
  | "goalFit.indirect"
  | "goalFit.unreachable"
  | "warmPath.found"
  | "bridgeRisk.found"
  | "reciprocityGap.credit"
  | "reciprocityGap.debt"
  | "dormantTie.quiet"
  | "dormantTie.unlogged"
  | "coverage.found"

export type Finding = {
  message: LensMessage
  values: Record<string, string | number>
  nodeIds: string[]
  edgeIds: string[]
}

type LensFinding = Finding & HighlightStyle

export type Lens = { kind: LensKind; findings: LensFinding[] }

export type MoveView = AnalysisHighlight & {
  kind: MoveKind
  person: string
  partner: string
  facts: MoveFact[]
  aim?: Aim
}

export type MoveCandidate = { move: PlannedMove; score: number }

export function getMovePeople(move: PlannedMove) {
  return "partnerId" in move ? [move.personId, move.partnerId] : [move.personId]
}
