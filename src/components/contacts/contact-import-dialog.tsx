"use client"

import { useMemo, useState } from "react"
import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { TagField } from "@/components/tags/tag-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { TextInput } from "@/components/ui/text-input"
import { getImportCapacity, matchContacts } from "@/lib/graph/contacts"
import { fold } from "@/lib/graph/search"
import { GRAPH_SIZE_LIMITS } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"

import type { ContactCard } from "@/lib/contacts"

const BULK_SELECT_LIMIT = 50

function filterCards(cards: ContactCard[], query: string) {
  const needle = fold(query)
  if (!needle) return cards

  return cards.filter((card) =>
    [card.name, ...card.phones, ...card.emails].some((value) => fold(value).includes(needle)),
  )
}

function ContactRow({
  card,
  checked,
  disabled,
  onChange,
}: {
  card: ContactCard
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}) {
  const detail = card.phones[0] ?? card.emails[0]

  return (
    <li>
      <label className="hover:bg-shade-2 flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 transition-colors has-disabled:cursor-default has-disabled:hover:bg-transparent">
        <Checkbox
          checked={checked}
          disabled={disabled}
          onCheckedChange={(state) => onChange(state === true)}
        />
        <span className="min-w-0 flex-1">
          <span className="text-text-main text-app-sm block truncate">
            <bdi>{card.name}</bdi>
          </span>
          {detail && (
            <span className="text-text-muted text-app-xs block truncate">
              <bdi dir="ltr">{detail}</bdi>
            </span>
          )}
        </span>
      </label>
    </li>
  )
}

export function ContactImportDialog({
  cards,
  skipped,
  onClose,
}: {
  cards: ContactCard[]
  skipped: number
  onClose: () => void
}) {
  const t = useTranslations("Contacts")
  const actionsT = useTranslations("Actions")
  const navigationT = useTranslations("Navigation")
  const importContacts = useGraphStore((state) => state.importContacts)
  const [{ matches, capacity }] = useState(() => {
    const { nodes } = useGraphStore.getState()
    return { matches: matchContacts(nodes, cards), capacity: getImportCapacity(nodes) }
  })
  const [query, setQuery] = useState("")
  const [chosen, setChosen] = useState<ReadonlySet<ContactCard>>(new Set())
  const [tagIds, setTagIds] = useState<string[]>([])
  const linked = matches.filter((match) => match.personId).length
  const fresh = useMemo(
    () =>
      matches
        .flatMap(({ card, personId }) => (personId ? [] : card))
        .sort((first, second) => first.name.localeCompare(second.name)),
    [matches],
  )
  const shown = useMemo(() => filterCards(fresh, query), [fresh, query])
  const shownChosen = shown.filter((card) => chosen.has(card)).length
  const full = chosen.size >= capacity
  const canSelectShown = shown.length > 0 && shown.length <= BULK_SELECT_LIMIT

  const select = (selection: ContactCard[], checked: boolean) =>
    setChosen((current) => {
      const next = new Set(current)
      for (const card of selection) {
        if (!checked) next.delete(card)
        else if (next.size < capacity) next.add(card)
      }
      return next
    })

  const confirm = () => {
    if (importContacts(matches, [...chosen], tagIds)) {
      toast(chosen.size ? t("added", { count: chosen.size }) : t("updated"))
    }
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={actionsT("close")}>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
        <p className="text-text-muted text-app-xs mt-3 tabular-nums">
          {t("counts", { fresh: fresh.length, linked })}
          {skipped > 0 && ` · ${t("skipped", { count: skipped })}`}
        </p>

        {fresh.length > 0 ? (
          <>
            <TextInput
              type="search"
              className="mt-2 w-full shrink-0"
              value={query}
              aria-label={t("search")}
              placeholder={t("search")}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="text-text-muted text-app-xs flex min-h-9 shrink-0 items-center gap-3 px-2.5">
              {canSelectShown ? (
                <label className="flex cursor-pointer items-center gap-3">
                  <Checkbox
                    checked={
                      shownChosen === shown.length ? true : shownChosen > 0 && "indeterminate"
                    }
                    onCheckedChange={(state) => select(shown, state === true)}
                  />
                  {t("selectShown")}
                </label>
              ) : (
                <span>{t("narrowToSelect", { limit: BULK_SELECT_LIMIT })}</span>
              )}
              <span className="ms-auto tabular-nums">{t("selected", { count: chosen.size })}</span>
            </div>
            <ul className="-mx-1 min-h-24 flex-1 scrollbar-thin overflow-y-auto px-1">
              {shown.map((card, index) => (
                <ContactRow
                  key={`${card.name}:${index}`}
                  card={card}
                  checked={chosen.has(card)}
                  disabled={full && !chosen.has(card)}
                  onChange={(checked) => select([card], checked)}
                />
              ))}
              {shown.length === 0 && (
                <li className="text-text-muted text-app-sm px-2.5 py-3">
                  {navigationT("noMatches")}
                </li>
              )}
            </ul>
          </>
        ) : (
          <p className="bg-shade-2 text-text-muted text-app-sm mt-3 rounded-xl p-3">
            {t("allLinked")}
          </p>
        )}

        {full && (
          <p className="text-text-muted text-app-xs mt-2">
            {t("full", { limit: GRAPH_SIZE_LIMITS.nodes })}
          </p>
        )}
        {chosen.size > 0 && (
          <div className="mt-3 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="text-text-muted text-app-xs">{t("tagAdded")}</span>
            <TagField selected={tagIds} onChange={setTagIds} />
          </div>
        )}
        <div className="mt-3 flex shrink-0 justify-end gap-1.5">
          <Button className="bg-transparent" onClick={onClose}>
            {actionsT("cancel")}
          </Button>
          <Button
            active
            className="disabled:cursor-default disabled:opacity-40"
            disabled={chosen.size === 0 && linked === 0}
            onClick={confirm}
          >
            {t("confirm", { count: chosen.size })}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
