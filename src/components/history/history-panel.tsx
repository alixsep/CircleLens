"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { History, Users } from "lucide-react"

import { OUTCOME_ICONS } from "@/components/act/move-card"
import { useToday } from "@/components/graph/use-today"
import { SectionLabel } from "@/components/inspector/inspector-shell"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { TextArea } from "@/components/ui/text-input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { MOVE_OUTCOMES } from "@/lib/graph/analysis"
import { CONTACT_NOTE_LENGTH, getDuePeople } from "@/lib/graph/plan"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"

import { CadencePicker } from "./cadence-picker"
import { ContactEntry } from "./contact-entry"

import type { MoveOutcome } from "@/lib/graph/analysis"
import type { Contact } from "@/lib/graph/plan"
import type { GraphNode, GraphRuntimeNode } from "@/lib/graph/structure"

function Composer({ person }: { person: GraphNode }) {
  const t = useTranslations("Graph")
  const actT = useTranslations("Act")
  const today = useToday()
  const updateNode = useGraphStore((state) => state.updateNode)
  const logContact = useGraphStore((state) => state.logContact)
  const [note, setNote] = useState("")

  const log = (outcome: MoveOutcome) => {
    logContact(person.id, { date: today, outcome, ...(note.trim() && { note: note.trim() }) })
    setNote("")
  }

  return (
    <section className="flex min-h-0 flex-col">
      <SectionLabel>{t("lastContact")}</SectionLabel>
      <div className="flex shrink-0 gap-1.5">
        <DatePicker
          label={t("lastContact")}
          placeholder={t("contactUnlogged")}
          className="flex-1"
          value={person.lastContact}
          max={today}
          onChange={(lastContact) => updateNode(person.id, { lastContact })}
        />
        <Button onClick={() => updateNode(person.id, { lastContact: today })}>
          {t("contactToday")}
        </Button>
      </div>
      <CadencePicker
        className="mt-1.5"
        value={person.cadence}
        onChange={(cadence) => updateNode(person.id, { cadence })}
      />
      <SectionLabel htmlFor="contact-note" className="mt-3">
        {t("logContact")}
      </SectionLabel>
      <TextArea
        id="contact-note"
        className="min-h-16 w-full flex-1"
        value={note}
        maxLength={CONTACT_NOTE_LENGTH}
        placeholder={t("contactNote")}
        onChange={(event) => setNote(event.target.value)}
      />
      <div
        className="mt-1.5 grid grid-cols-3 gap-1.5"
        role="group"
        aria-label={actT("howDidTheyRespond")}
      >
        {MOVE_OUTCOMES.map((outcome) => {
          const Icon = OUTCOME_ICONS[outcome]
          const label = t("logAs", { outcome: actT(`outcomes.${outcome}`) })

          return (
            <Tooltip key={outcome}>
              <TooltipTrigger asChild>
                <Button aria-label={label} onClick={() => log(outcome)}>
                  <Icon className="size-4" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          )
        })}
      </div>
    </section>
  )
}

function DueList({ due }: { due: ReturnType<typeof getDuePeople<GraphRuntimeNode>> }) {
  const t = useTranslations("Graph")
  const revealNode = useGraphStore((state) => state.revealNode)

  return (
    <section className="flex min-h-0 flex-col">
      <SectionLabel>{t("dueTitle")}</SectionLabel>
      <ul className="flex min-h-0 scrollbar-thin flex-col gap-1 overflow-y-auto">
        {due.map(({ person, overdue }) => (
          <li key={person.id}>
            <button
              type="button"
              className="bg-shade-2 hover:bg-shade-3 flex min-h-11 w-full cursor-pointer flex-col justify-center rounded-xl px-2.5 text-start transition-colors"
              onClick={() => revealNode(person.id)}
            >
              <span className="text-text-main text-app-sm w-full truncate">{person.label}</span>
              <span className="text-text-muted text-app-xs">
                {Number.isFinite(overdue) ? t("overdue", { days: overdue }) : t("contactUnlogged")}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function HistoryPanel() {
  const t = useTranslations("Graph")
  const nodes = useGraphStore((state) => state.nodes)
  const replies = useGraphStore((state) => state.plan.replies)
  const selectedNodeId = useGraphStore((state) => state.selectedNodeId)
  const setSelection = useGraphStore((state) => state.setSelection)
  const today = useToday()
  const [editing, setEditing] = useState<Contact | null>(null)
  const person = nodes.find((node) => node.id === selectedNodeId && node.id !== ME_NODE_ID)
  const labels = new Map(nodes.map((node) => [node.id, node.label]))
  const entries = Object.entries(replies)
    .filter(([personId]) => (person ? personId === person.id : labels.has(personId)))
    .flatMap(([personId, contacts]) =>
      contacts.toReversed().map((contact) => ({ personId, contact })),
    )
    .sort((a, b) => b.contact.date.localeCompare(a.contact.date))
  const due = person ? [] : getDuePeople(nodes, today)

  return (
    <div className="@inspector:h-full flex min-h-0 max-w-full flex-col p-3 pt-0">
      <header className="mb-2 flex min-h-7 items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="text-text-main text-app-md truncate font-semibold">
            {person?.label ?? t("everyone")}
          </h2>
          <span className="text-text-muted text-app-xs shrink-0 tabular-nums">
            {t("contactCount", { count: entries.length })}
          </span>
        </div>
        {person && (
          <button
            type="button"
            className="text-text-muted hover:text-text-main hover:bg-shade-2 text-app-xs flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 transition-colors"
            onClick={() => setSelection(null, null)}
          >
            <Users className="size-3.5" aria-hidden="true" />
            {t("everyone")}
          </button>
        )}
      </header>

      <div className="@inspector:grid-cols-[240px_minmax(0,1fr)] @inspector:gap-6 grid min-h-0 flex-1 grid-cols-1 gap-3">
        {person ? (
          <Composer key={person.id} person={person} />
        ) : due.length > 0 ? (
          <DueList due={due} />
        ) : (
          <p
            className={cn(
              "bg-shade-2 text-text-muted text-app-sm flex items-start gap-2 self-start rounded-xl p-3 leading-relaxed",
              entries.length === 0 && "@inspector:col-span-2",
            )}
          >
            <History className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {t("pickPerson")}
          </p>
        )}

        {(person || entries.length > 0 || due.length > 0) && (
          <ol className="@inspector:overflow-y-auto @inspector:pe-1 flex min-h-0 scrollbar-thin flex-col gap-1">
            {entries.length === 0 ? (
              <li className="bg-shade-2 text-text-muted text-app-sm flex min-h-24 flex-1 items-center justify-center rounded-xl p-3 text-center leading-relaxed">
                {t("noContacts")}
              </li>
            ) : (
              entries.map(({ personId, contact }, index) => (
                <ContactEntry
                  key={`${personId}:${contact.date}:${index}`}
                  personId={personId}
                  personLabel={person ? undefined : labels.get(personId)}
                  contact={contact}
                  editing={contact === editing}
                  onEdit={(edit) => setEditing(edit ? contact : null)}
                />
              ))
            )}
          </ol>
        )}
      </div>
    </div>
  )
}
