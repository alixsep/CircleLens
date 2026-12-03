"use client"

import { useLocale } from "next-intl"

import { DayPicker as PersianDayPicker } from "@daypicker/persian"
import { DayPicker } from "@daypicker/react"
import { ar, de, enUS, es, fr, hi, ja, pt, zhCN } from "@daypicker/react/locale"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { getLocaleDirection } from "@/i18n/locales"

import type { AppLocale } from "@/i18n/locales"
import type {
  ClassNames,
  CustomComponents,
  DayPickerLocale,
  PropsBase,
  PropsSingle,
} from "@daypicker/react"
import type { ComponentProps } from "react"

const GREGORIAN_LOCALES = {
  en: enUS,
  fr,
  es,
  de,
  pt,
  ja,
  zh: zhCN,
  hi,
  ar,
} as const satisfies Record<Exclude<AppLocale, "fa">, DayPickerLocale>

const NAV_BUTTON_CLASS_NAME =
  "text-text-muted hover:text-text-main hover:bg-shade-2 focus-visible:outline-text-muted aria-disabled:hover:text-text-muted flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-transparent"

const CALENDAR_CLASS_NAMES: Partial<ClassNames> = {
  root: "text-app-sm select-none",
  months: "relative",
  month_caption: "flex h-8 items-center ps-2",
  caption_label: "text-app-md font-medium",
  nav: "absolute end-0 top-0 z-10 flex",
  button_previous: NAV_BUTTON_CLASS_NAME,
  button_next: NAV_BUTTON_CLASS_NAME,
  month_grid: "mt-1 border-separate border-spacing-0.5",
  weekday: "text-text-muted text-app-xs size-8 font-normal",
  day: "p-0 text-center",
  day_button:
    "hover:bg-shade-2 focus-visible:outline-text-muted relative flex size-8 cursor-pointer items-center justify-center rounded-lg tabular-nums transition-colors focus-visible:outline disabled:cursor-default disabled:hover:bg-transparent",
  today: "*:after:absolute *:after:bottom-1 *:after:size-1 *:after:rounded-full *:after:bg-current",
  selected: "*:bg-text-main *:text-shade-0 *:hover:bg-text-main/90",
  disabled: "text-text-muted/40",
  hidden: "invisible",
}

function CalendarChevron({ orientation }: ComponentProps<CustomComponents["Chevron"]>) {
  const Icon = orientation === "left" ? ChevronLeft : ChevronRight

  return <Icon className="size-4 rtl:rotate-180" />
}

const CALENDAR_COMPONENTS: Partial<CustomComponents> = { Chevron: CalendarChevron }

type CalendarProps = Omit<PropsBase, "locale" | "dir" | "numerals" | "classNames" | "components"> &
  PropsSingle

export function Calendar(props: CalendarProps) {
  const locale = useLocale() as AppLocale
  const calendarProps = {
    classNames: CALENDAR_CLASS_NAMES,
    components: CALENDAR_COMPONENTS,
    ...props,
  }

  return locale === "fa" ? (
    <PersianDayPicker {...calendarProps} />
  ) : (
    <DayPicker
      locale={GREGORIAN_LOCALES[locale]}
      dir={getLocaleDirection(locale)}
      {...calendarProps}
    />
  )
}
