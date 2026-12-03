import { findGoalFits, findWarmPaths } from "./goal-lenses"
import { findBridgeRisks, findUncovered } from "./network-lenses"
import { findDormantTies, findReciprocityGaps } from "./relationship-lenses"
import { LENS_KINDS, LENS_STYLES } from "./types"

import type { AnalysisContext } from "./context"
import type { Finding, Lens, LensKind } from "./types"

const FIND: Record<LensKind, (context: AnalysisContext) => Finding[]> = {
  goalFit: findGoalFits,
  warmPath: findWarmPaths,
  bridgeRisk: findBridgeRisks,
  reciprocityGap: findReciprocityGaps,
  dormantTie: findDormantTies,
  coverage: findUncovered,
}

export function analyzeLenses(context: AnalysisContext): Lens[] {
  return LENS_KINDS.map((kind) => ({
    kind,
    findings: FIND[kind](context).map((finding) => ({ ...finding, ...LENS_STYLES[kind] })),
  }))
}
