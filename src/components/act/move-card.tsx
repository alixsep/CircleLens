import { useLocale, useTranslations } from "next-intl"

import {
  CalendarClock,
  Check,
  Frown,
  Gift,
  HandHelping,
  History,
  Meh,
  Route,
  Scissors,
  SkipForward,
  Smile,
  Waypoints,
} from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { getLocaleDirection } from "@/i18n/locales"
import { MOVE_OUTCOMES } from "@/lib/graph/analysis"
import { cn, isolateBidi } from "@/lib/utils"

import type { WeekMove } from "@/components/act/use-week"
import type { AppLocale } from "@/i18n/locales"
import type { MoveKind, MoveOutcome } from "@/lib/graph/analysis"
import type { LucideIcon } from "lucide-react"

const MOVE_ICONS = {
  keep: CalendarClock,
  give: Gift,
  ask: HandHelping,
  revive: History,
  introduce: Route,
  broker: Waypoints,
  letGo: Scissors,
} as const satisfies Record<MoveKind, LucideIcon>

export const OUTCOME_ICONS = {
  warm: Smile,
  neutral: Meh,
  cold: Frown,
} as const satisfies Record<MoveOutcome, LucideIcon>

type MoveCardProps = {
  move: WeekMove
  active: boolean
  onSelect: () => void
  onResolve: (outcome: MoveOutcome) => void
  onSkip: () => void
}

function ActionButton({
  icon: Icon,
  iconClassName,
  label,
  onClick,
}: {
  icon: LucideIcon
  iconClassName?: string
  label: string
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="text-text-muted hover:text-text-main hover:bg-shade-4 flex size-7 cursor-pointer items-center justify-center rounded-lg transition-colors"
          onClick={onClick}
        >
          <Icon className={cn("size-4", iconClassName)} />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function MoveCard({ move, active, onSelect, onResolve, onSkip }: MoveCardProps) {
  const t = useTranslations("Act")
  const direction = getLocaleDirection(useLocale() as AppLocale)
  const done = move.outcome !== undefined
  const Icon = done ? Check : MOVE_ICONS[move.kind]
  const OutcomeIcon = move.outcome && move.kind !== "letGo" ? OUTCOME_ICONS[move.outcome] : Check
  const names = isolateBidi({ person: move.person, partner: move.partner }, direction)
  const facts = move.facts
    .map((fact) =>
      t(
        `facts.${fact.key}`,
        "value" in fact ? isolateBidi({ value: fact.value }, direction) : undefined,
      ),
    )
    .join(" · ")

  return (
    <li
      className={cn(
        "bg-shade-2 @inspector:grid-cols-[minmax(0,1fr)_auto] @inspector:gap-2 @inspector:pe-1.5 grid grid-cols-1 items-center rounded-xl transition-colors",
        active && "bg-shade-3",
      )}
    >
      <button
        type="button"
        aria-pressed={active}
        className={cn(
          "@inspector:pe-0 grid min-h-13 min-w-0 cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-2.5 py-2 ps-2.5 pe-3.5 text-start",
          done ? "items-center" : "items-start",
        )}
        onClick={onSelect}
      >
        <span
          className={cn("rounded-lg p-1.5", !done && "mt-0.5")}
          style={{ background: `${move.color}18` }}
        >
          <Icon className="size-3.5" style={{ color: move.color }} />
        </span>
        <span className={cn("min-w-0", done && "opacity-60")}>
          <span
            className={cn("text-text-main text-app-sm block font-medium", !active && "truncate")}
          >
            {t(`titles.${move.kind}`, names)}
          </span>
          {!done && (
            <>
              <span
                className={cn(
                  "text-text-muted text-app-xs mt-0.5 block tabular-nums",
                  !active && "truncate",
                )}
              >
                {facts}
              </span>
              {active && (
                <span className="text-text-main/80 text-app-xs mt-1.5 block leading-relaxed text-pretty">
                  {move.aim ? t(`aims.${move.aim}`, names) : t(`hints.${move.kind}`, names)}
                </span>
              )}
            </>
          )}
        </span>
      </button>

      <div
        className={cn(
          "@inspector:flex @inspector:p-0 items-center ps-10 pe-2 pb-2",
          active ? "flex" : "hidden",
        )}
      >
        {move.outcome ? (
          <span className="text-text-muted text-app-xs flex items-center gap-1 px-1.5">
            <OutcomeIcon className="size-3.5" aria-hidden="true" />
            {move.kind === "letGo" ? t("markDone") : t(`outcomes.${move.outcome}`)}
          </span>
        ) : (
          <span className="@inspector:justify-start flex flex-1 items-center justify-between">
            {move.kind === "letGo" ? (
              <ActionButton
                icon={Check}
                label={t("markDone")}
                onClick={() => onResolve("neutral")}
              />
            ) : (
              <span className="flex" role="group" aria-label={t("howDidTheyRespond")}>
                {MOVE_OUTCOMES.map((outcome) => (
                  <ActionButton
                    key={outcome}
                    icon={OUTCOME_ICONS[outcome]}
                    label={t(`outcomes.${outcome}`)}
                    onClick={() => onResolve(outcome)}
                  />
                ))}
              </span>
            )}
            <span className="bg-shade-4 @inspector:block mx-1 hidden h-4 w-px" aria-hidden="true" />
            <ActionButton
              icon={SkipForward}
              iconClassName="rtl:rotate-180"
              label={t("skip")}
              onClick={onSkip}
            />
          </span>
        )}
      </div>
    </li>
  )
}
