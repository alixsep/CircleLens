export const ANALYSIS_KINDS = [
  "goalFit",
  "warmPath",
  "bridgeRisk",
  "reciprocityGap",
  "dormantTie",
  "coverage",
] as const

export type AnalysisKind = (typeof ANALYSIS_KINDS)[number]

export type AnalysisWeights = {
  wealth: number
  social: number
  status: number
}

export type AnalysisHighlight = {
  kind: AnalysisKind
  nodeIds: string[]
  edgeIds: string[]
  color: string
}

export type AnalysisRecommendation = AnalysisHighlight & {
  id: AnalysisKind
  kind: AnalysisKind
  priority: number
  state: "action" | "clear"
  values: Record<string, string | number>
}

export const DEFAULT_ANALYSIS_WEIGHTS: AnalysisWeights = {
  wealth: 1 / 3,
  social: 1 / 3,
  status: 1 / 3,
}

export const ANALYSIS_COLORS = {
  goalFit: "#e6398a",
  warmPath: "#22d3ee",
  bridgeRisk: "#f59e0b",
  reciprocityGap: "#a78bfa",
  dormantTie: "#94a3b8",
  coverage: "#34d399",
} as const satisfies Record<AnalysisKind, string>
