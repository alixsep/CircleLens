import { rankBy } from "./context"
import { isEngaged } from "./strategy"
import { ANALYSIS_THRESHOLDS } from "./types"

import type { AnalysisContext, Tie } from "./context"
import type { MoveCandidate } from "./types"

const { closeTie, highFit, investDue, keepDue, lowFit, shadow } = ANALYSIS_THRESHOLDS

function canInvest(tie: Tie) {
  return isEngaged(tie) && tie.fit >= highFit && tie.overdue >= investDue
}

export function findKeepMoves({ ties }: AnalysisContext): MoveCandidate[] {
  return ties
    .filter((tie) => isEngaged(tie) && tie.edge.type >= closeTie && tie.overdue >= keepDue)
    .map((tie) => ({
      move: { kind: "keep", personId: tie.person.id },
      score: (tie.value * Math.min(tie.overdue, 2)) / 2,
    }))
}

export function findDueCheckIns({ ties }: AnalysisContext): MoveCandidate[] {
  const due = ties.filter((tie) => tie.person.cadence && tie.overdue >= 1)

  return rankBy(
    due,
    (tie) => tie.overdue,
    (tie) => tie.person,
  ).map((tie) => ({ move: { kind: "keep", personId: tie.person.id }, score: tie.overdue }))
}

export function findGiveMoves({ ties }: AnalysisContext): MoveCandidate[] {
  return ties
    .filter((tie) => canInvest(tie) && tie.future >= shadow && tie.received <= tie.given)
    .map((tie) => ({
      move: { kind: "give", personId: tie.person.id },
      score: (tie.fit * tie.future * (1 + tie.given - tie.received)) / 5,
    }))
}

export function findAskMoves({ ties }: AnalysisContext): MoveCandidate[] {
  return ties
    .filter(
      (tie) =>
        canInvest(tie) &&
        tie.stance !== "forgive" &&
        tie.edge.type >= closeTie &&
        tie.received > tie.given,
    )
    .map((tie) => ({
      move: { kind: "ask", personId: tie.person.id },
      score: (tie.fit * tie.future * (tie.received - tie.given)) / 4,
    }))
}

export function findReviveMoves({ ties }: AnalysisContext): MoveCandidate[] {
  return ties
    .filter((tie) => isEngaged(tie) && tie.edge.type < closeTie && tie.overdue >= 1)
    .map((tie) => ({
      move: { kind: "revive", personId: tie.person.id },
      score: (tie.fit * Math.min(tie.overdue, 2)) / 2,
    }))
}

export function findLetGoMoves({ ties }: AnalysisContext): MoveCandidate[] {
  return ties
    .filter(
      (tie) =>
        tie.edge.type > 1 &&
        (!isEngaged(tie) || (tie.given + tie.received < 0 && tie.fit < lowFit)),
    )
    .map((tie) => ({
      move: { kind: "letGo", personId: tie.person.id },
      score: 1 - tie.fit,
    }))
}
