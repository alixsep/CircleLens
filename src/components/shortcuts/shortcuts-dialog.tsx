"use client"

import { useTranslations } from "next-intl"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { ShortcutKeys } from "@/components/ui/shortcut-keys"
import { SHORTCUT_GROUPS, SHORTCUTS } from "@/lib/keyboard"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { ShortcutName } from "@/lib/keyboard"

const LABELS = {
  newPerson: "Graph.newPerson",
  metSomeone: "QuickAdd.title",
  search: "Navigation.search",
  analysis: "Navigation.analysis",
  act: "Navigation.act",
  history: "Navigation.history",
  focus: "Navigation.focus",
  rings: "Navigation.display.rings",
  tags: "Navigation.display.tags",
  undo: "Actions.undo",
  redo: "Actions.redo",
  shortcuts: "Shortcuts.title",
} as const satisfies Record<ShortcutName, string>

const NAMES = Object.keys(SHORTCUTS) as ShortcutName[]

export function ShortcutsDialog() {
  const t = useTranslations("Shortcuts")
  const labelT = useTranslations()
  const open = useWorkspaceStore((state) => state.shortcutsOpen)
  const setOpen = useWorkspaceStore((state) => state.setShortcutsOpen)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-xl"
        closeLabel={labelT("Actions.close")}
        onOpenAutoFocus={(event) => {
          const content = event.currentTarget as HTMLElement
          event.preventDefault()
          content.focus()
        }}
      >
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
        <div className="mt-4 grid scrollbar-thin gap-x-6 gap-y-4 overflow-y-auto sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group}>
              <h3 className="text-text-muted text-app-xs mb-1 font-medium">
                {t(`groups.${group}`)}
              </h3>
              <ul>
                {NAMES.filter((name) => SHORTCUTS[name].group === group).map((name) => (
                  <li key={name} className="flex h-8 items-center justify-between gap-3">
                    <span className="truncate">{labelT(LABELS[name])}</span>
                    <ShortcutKeys
                      name={name}
                      className="bg-shade-3 text-text-muted text-app-xs shrink-0 rounded-md px-1.5 py-0.5"
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
