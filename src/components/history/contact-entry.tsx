"use client"

import { useState } from "react"
import { useFormatter, useTranslations } from "next-intl"

import { Pencil, X } from "lucide-react"

import { OUTCOME_ICONS } from "@/components/act/move-card"
import { useToday } from "@/components/graph/use-today"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { TextInput } from "@/components/ui/text-input"
import { fromIsoDate } from "@/lib/date"
import { MOVE_OUTCOMES } from "@/lib/graph/analysis"
import { CONTACT_NOTE_LENGTH } from "@/lib/graph/plan"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"

import type { Contact } from "@/lib/graph/plan"

const ICON_BUTTON_CLASS_NAME =
  "text-text-muted hover:text-text-main hover:bg-shade-3 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors"

type ContactEntryProps = {
  personId: string
  personLabel?: string
  contact: Contact
  editing: boolean
  onEdit: (editing: boolean) => void
}

function ContactForm({
  personId,
  contact,
  onDone,
}: {
  personId: string
  contact: Contact
  onDone: () => void
}) {
  const t = useTranslations("Graph")
  const actionsT = useTranslations("Actions")
  const actT = useTranslations("Act")
  const today = useToday()
  const reviseContact = useGraphStore((state) => state.reviseContact)
  const [note, setNote] = useState(contact.note ?? "")
  const [outcome, setOutcome] = useState(contact.outcome)
  const [date, setDate] = useState(contact.date)

  const save = () => {
    const trimmed = note.trim()
    reviseContact(personId, contact, {
      date,
      outcome,
      ...(contact.kind && { kind: contact.kind }),
      ...(trimmed && { note: trimmed }),
    })
    onDone()
  }

  return (
    <form
      className="bg-shade-2 flex shrink-0 flex-col gap-1.5 rounded-xl p-1.5"
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
    >
      <TextInput
        autoFocus
        type="text"
        className="bg-shade-3 focus:bg-shade-4 w-full"
        value={note}
        maxLength={CONTACT_NOTE_LENGTH}
        aria-label={t("contactNote")}
        placeholder={t("contactNote")}
        onChange={(event) => setNote(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && onDone()}
      />
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex" role="radiogroup" aria-label={actT("howDidTheyRespond")}>
          {MOVE_OUTCOMES.map((option) => {
            const Icon = OUTCOME_ICONS[option]

            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={option === outcome}
                aria-label={actT(`outcomes.${option}`)}
                className={cn(
                  ICON_BUTTON_CLASS_NAME,
                  "size-9",
                  option === outcome && "bg-shade-4 text-text-main",
                )}
                onClick={() => setOutcome(option)}
              >
                <Icon className="size-4" aria-hidden="true" />
              </button>
            )
          })}
        </div>
        <DatePicker
          label={t("contactDate")}
          placeholder={t("contactDate")}
          className="bg-shade-3 hover:bg-shade-4 data-[state=open]:bg-shade-4"
          value={date}
          max={today}
          onChange={(value) => value && setDate(value)}
        />
        <div className="ms-auto flex gap-1.5">
          <Button type="button" className="bg-transparent" onClick={onDone}>
            {actionsT("cancel")}
          </Button>
          <Button type="submit" className="bg-shade-3 hover:bg-shade-4">
            {actionsT("save")}
          </Button>
        </div>
      </div>
    </form>
  )
}

export function ContactEntry({
  personId,
  personLabel,
  contact,
  editing,
  onEdit,
}: ContactEntryProps) {
  const t = useTranslations("Graph")
  const actT = useTranslations("Act")
  const format = useFormatter()
  const revealNode = useGraphStore((state) => state.revealNode)
  const forgetContact = useGraphStore((state) => state.forgetContact)

  if (editing) {
    return (
      <li className="shrink-0">
        <ContactForm personId={personId} contact={contact} onDone={() => onEdit(false)} />
      </li>
    )
  }

  const Icon = OUTCOME_ICONS[contact.outcome]
  const outcome = actT(`outcomes.${contact.outcome}`)
  const summary = contact.note ?? (contact.kind && t(`contactKinds.${contact.kind}`))
  const detail = personLabel ? (summary ?? outcome) : summary && outcome

  return (
    <li className="group/contact bg-shade-2 flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl ps-2.5 pe-1">
      <Icon className="text-text-muted size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        {personLabel ? (
          <button
            type="button"
            className="text-text-main text-app-sm block max-w-full cursor-pointer truncate hover:underline"
            onClick={() => revealNode(personId)}
          >
            {personLabel}
          </button>
        ) : (
          <span className="text-text-main text-app-sm block truncate">
            <bdi>{summary ?? outcome}</bdi>
          </span>
        )}
        <span className="text-text-muted text-app-xs block truncate">
          {format.dateTime(fromIsoDate(contact.date), { dateStyle: "medium" })}
          {detail && (
            <>
              {" · "}
              <bdi>{detail}</bdi>
            </>
          )}
        </span>
      </span>
      <span className="flex opacity-0 transition-opacity group-focus-within/contact:opacity-100 group-hover/contact:opacity-100">
        <button
          type="button"
          aria-label={t("editContact")}
          className={ICON_BUTTON_CLASS_NAME}
          onClick={() => onEdit(true)}
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={t("forgetContact")}
          className={ICON_BUTTON_CLASS_NAME}
          onClick={() => forgetContact(personId, contact)}
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </span>
    </li>
  )
}
