import { useLocale, useTranslations } from "next-intl"

import { Check, ChevronRight, MessageCircle, Route } from "lucide-react"

import { getLocaleDirection } from "@/i18n/locales"
import { cn, isolateBidi } from "@/lib/utils"

import type { FocusRoute } from "@/components/focus/use-focus"
import type { AppLocale } from "@/i18n/locales"

type RouteCardProps = {
  route: FocusRoute
  color: string
  active: boolean
  onSelect: () => void
  onTalked: () => void
}

export function RouteCard({ route, color, active, onSelect, onTalked }: RouteCardProps) {
  const t = useTranslations("Focus")
  const actT = useTranslations("Act")
  const direction = getLocaleDirection(useLocale() as AppLocale)
  const { next } = route
  const names = isolateBidi({ person: next.person, partner: next.partner }, direction)
  const step = actT(`titles.${next.kind}`, names)
  const TalkedIcon = route.inTouch ? Check : MessageCircle

  return (
    <li
      className={cn(
        "bg-shade-2 flex flex-col rounded-xl transition-colors",
        active && "bg-shade-3",
      )}
    >
      <button
        type="button"
        aria-pressed={active}
        className="grid w-full min-w-0 flex-1 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5 py-2 ps-2.5 pe-3.5 text-start"
        onClick={onSelect}
      >
        <span className="mt-0.5 rounded-lg p-1.5" style={{ background: `${color}18` }}>
          <Route className="size-3.5" style={{ color }} />
        </span>
        <span className="min-w-0">
          <span className="text-text-main text-app-sm flex flex-wrap items-center gap-x-1 font-medium">
            {route.people.map((person, index) => (
              <span key={route.nodeIds[index + 1]} className="flex items-center gap-x-1">
                {index > 0 && (
                  <ChevronRight
                    className="text-text-muted size-3 shrink-0 rtl:rotate-180"
                    aria-hidden="true"
                  />
                )}
                {person}
              </span>
            ))}
          </span>
          <span className={cn("text-text-muted text-app-xs mt-0.5 block", !active && "truncate")}>
            {t("intros", { count: route.nodeIds.length - 2 })} · {t("next", { step })}
          </span>
        </span>
      </button>

      {active && (
        <div className="ps-9.5 pe-2 pb-2">
          <button
            type="button"
            disabled={route.inTouch}
            className="text-text-muted hover:text-text-main hover:bg-shade-4 text-app-xs disabled:hover:text-text-muted flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2 transition-colors disabled:cursor-default disabled:hover:bg-transparent"
            onClick={onTalked}
          >
            <TalkedIcon className="size-3.5" aria-hidden="true" />
            {route.inTouch
              ? actT("facts.quiet", { value: 0 })
              : t("talkedToday", isolateBidi({ person: route.door.label }, direction))}
          </button>
        </div>
      )}
    </li>
  )
}
