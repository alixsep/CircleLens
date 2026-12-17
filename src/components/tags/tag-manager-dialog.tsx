"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { Trash2 } from "lucide-react"
import { toast } from "sonner"

import { TagDot } from "@/components/tags/tag-chip"
import { useTagUsage } from "@/components/tags/use-tag-usage"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { IconButton } from "@/components/ui/icon-button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { TextInput } from "@/components/ui/text-input"
import { TAG_COLOR_NAMES, TAG_LIMITS } from "@/lib/graph/tags"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"

import type { Tag } from "@/lib/graph/tags"

function ColorPicker({ tag }: { tag: Tag }) {
  const t = useTranslations("Tags")
  const updateTag = useGraphStore((state) => state.updateTag)

  return (
    <Popover>
      <PopoverTrigger
        aria-label={t("color")}
        className="bg-shade-2 hover:bg-shade-3 data-[state=open]:bg-shade-3 grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg transition-colors"
      >
        <TagDot color={tag.color} className="size-3" />
      </PopoverTrigger>
      <PopoverContent className="grid grid-cols-4 gap-1">
        {TAG_COLOR_NAMES.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={t(`colors.${color}`)}
            aria-pressed={color === tag.color}
            className={cn(
              "hover:bg-shade-2 grid size-8 cursor-pointer place-items-center rounded-lg transition-colors",
              color === tag.color && "bg-shade-3",
            )}
            onClick={() => updateTag(tag.id, { color })}
          >
            <TagDot color={color} className="size-3" />
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}

function TagRow({ tag, count }: { tag: Tag; count: number }) {
  const t = useTranslations("Tags")
  const actionsT = useTranslations("Actions")
  const updateTag = useGraphStore((state) => state.updateTag)
  const [draft, setDraft] = useState<string | null>(null)

  const remove = () => {
    useGraphStore.getState().deleteTag(tag.id)
    toast(t("deleted", { name: tag.name }), {
      action: { label: actionsT("undo"), onClick: () => useGraphStore.getState().undo() },
    })
  }

  return (
    <li className="flex items-center gap-1.5">
      <ColorPicker tag={tag} />
      <TextInput
        className="min-w-0 flex-1"
        dir="auto"
        value={draft ?? tag.name}
        maxLength={TAG_LIMITS.name}
        aria-label={t("name")}
        onFocus={() => setDraft(tag.name)}
        onBlur={() => setDraft(null)}
        onChange={(event) => {
          setDraft(event.target.value)
          updateTag(tag.id, { name: event.target.value })
        }}
      />
      <span className="text-text-muted text-app-xs w-16 shrink-0 text-end tabular-nums">
        {t("people", { count })}
      </span>
      <IconButton icon={Trash2} label={t("delete")} className="size-9" onClick={remove} />
    </li>
  )
}

export function TagManagerDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("Tags")
  const actionsT = useTranslations("Actions")
  const { tags, counts } = useTagUsage()

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={actionsT("close")}>
        <DialogTitle>{t("manageTitle")}</DialogTitle>
        <DialogDescription>{t("manageDescription")}</DialogDescription>
        {tags.length > 0 ? (
          <ul className="-mx-1 mt-3 flex min-h-0 scrollbar-thin flex-col gap-1.5 overflow-y-auto px-1">
            {tags.map((tag) => (
              <TagRow key={tag.id} tag={tag} count={counts.get(tag.id) ?? 0} />
            ))}
          </ul>
        ) : (
          <p className="bg-shade-2 text-text-muted text-app-sm mt-3 rounded-xl p-3">{t("empty")}</p>
        )}
        <div className="mt-3 flex shrink-0 justify-end">
          <Button active onClick={onClose}>
            {actionsT("done")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
