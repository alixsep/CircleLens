"use client"

import { useRef, useState } from "react"
import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { useToday } from "@/components/graph/use-today"
import { PersonPicker } from "@/components/quick-add/person-picker"
import { TagField } from "@/components/tags/tag-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { TextInput } from "@/components/ui/text-input"
import { readDetail } from "@/lib/contacts"
import { readMeetingContext, saveMeetingContext } from "@/lib/graph/meeting"
import { CONTACT_NOTE_LENGTH } from "@/lib/graph/plan"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { keepKnownTags } from "@/lib/graph/tags"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { FormEvent, ReactNode } from "react"

const EMPTY_FIELDS = { name: "", detail: "", note: "", met: true }

function restoreContext() {
  const saved = readMeetingContext(localStorage, Date.now())
  const { nodes, tags } = useGraphStore.getState()
  const via = saved && nodes.some((node) => node.id === saved.viaId) ? saved.viaId : ME_NODE_ID

  return { viaId: via, tagIds: keepKnownTags(tags, saved?.tagIds ?? []) }
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-text-muted text-app-sm">{label}</span>
      {children}
      {error && <p className="text-error text-app-xs">{error}</p>}
    </div>
  )
}

function QuickAddForm({ onClose }: { onClose: () => void }) {
  const t = useTranslations("QuickAdd")
  const graphT = useTranslations("Graph")
  const actionsT = useTranslations("Actions")
  const today = useToday()
  const nameRef = useRef<HTMLInputElement>(null)
  const [context, setContext] = useState(restoreContext)
  const [fields, setFields] = useState(EMPTY_FIELDS)
  const [added, setAdded] = useState<{ id: string; name: string }[]>([])
  const detailInvalid = fields.detail.trim() !== "" && readDetail(fields.detail) === null
  const edit = (changes: Partial<typeof EMPTY_FIELDS>) => setFields({ ...fields, ...changes })

  const add = (event: FormEvent) => {
    event.preventDefault()
    if (!fields.name.trim() || detailInvalid) return

    const personId = useGraphStore.getState().meetPerson({ ...fields, ...context }, today)
    if (!personId) return toast.error(t("full"))

    saveMeetingContext(localStorage, context, Date.now())
    setAdded([...added, { id: personId, name: fields.name.trim() }])
    setFields(EMPTY_FIELDS)
    nameRef.current?.focus()
  }

  const close = () => {
    const last = added.at(-1)
    if (last) useGraphStore.getState().revealNode(last.id)
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent closeLabel={actionsT("close")}>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
        <form className="mt-4 flex min-h-0 flex-col gap-3" onSubmit={add}>
          <Field label={t("name")}>
            <TextInput
              ref={nameRef}
              autoFocus
              dir="auto"
              value={fields.name}
              aria-label={t("name")}
              onChange={(event) => edit({ name: event.target.value })}
            />
          </Field>
          <Field label={t("detail")} error={detailInvalid ? graphT("invalidDetail") : undefined}>
            <TextInput
              dir="auto"
              value={fields.detail}
              placeholder={graphT("addDetail")}
              aria-label={t("detail")}
              aria-invalid={detailInvalid}
              onChange={(event) => edit({ detail: event.target.value })}
            />
          </Field>
          <PersonPicker
            label={t("via")}
            value={context.viaId}
            onChange={(viaId) => setContext({ ...context, viaId })}
          />
          {context.viaId !== ME_NODE_ID && (
            <label className="text-text-muted text-app-sm -mt-1 flex cursor-pointer items-center gap-3 px-0.5">
              <Checkbox
                checked={!fields.met}
                onCheckedChange={(state) => edit({ met: state !== true })}
              />
              {t("notMet")}
            </label>
          )}
          <Field label={t("tags")}>
            <TagField
              selected={context.tagIds}
              onChange={(tagIds) => setContext({ ...context, tagIds })}
            />
          </Field>
          <Field label={t("note")}>
            <TextInput
              dir="auto"
              value={fields.note}
              maxLength={CONTACT_NOTE_LENGTH}
              placeholder={t("notePlaceholder")}
              aria-label={t("note")}
              onChange={(event) => edit({ note: event.target.value })}
            />
          </Field>
          <div className="mt-1 flex items-center gap-1.5">
            <p className="text-text-muted text-app-xs min-w-0 flex-1 truncate" aria-live="polite">
              {added.length > 0 && (
                <bdi>{t("added", { names: added.map(({ name }) => name).join(", ") })}</bdi>
              )}
            </p>
            <Button type="button" className="bg-transparent" onClick={close}>
              {actionsT("done")}
            </Button>
            <Button
              active
              type="submit"
              className="disabled:cursor-default disabled:opacity-40"
              disabled={!fields.name.trim() || detailInvalid}
            >
              {t("add")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function QuickAddDialog() {
  const open = useWorkspaceStore((state) => state.quickAddOpen)
  const setOpen = useWorkspaceStore((state) => state.setQuickAddOpen)

  return open && <QuickAddForm onClose={() => setOpen(false)} />
}
