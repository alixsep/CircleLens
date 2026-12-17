"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { Check, Plus, Settings2 } from "lucide-react"

import { TagChip, TagDot } from "@/components/tags/tag-chip"
import { TagManagerDialog } from "@/components/tags/tag-manager-dialog"
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { fold } from "@/lib/graph/search"
import { findTag, TAG_LIMITS } from "@/lib/graph/tags"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"

export function TagField({
  selected,
  onChange,
  className,
}: {
  selected: string[]
  onChange: (tagIds: string[]) => void
  className?: string
}) {
  const t = useTranslations("Tags")
  const tags = useGraphStore((state) => state.tags)
  const [open, setOpen] = useState(false)
  const [managing, setManaging] = useState(false)
  const [query, setQuery] = useState("")
  const needle = fold(query)
  const shown = tags.filter((tag) => fold(tag.name).includes(needle))
  const canCreate = needle !== "" && !findTag(tags, query) && tags.length < TAG_LIMITS.tags
  const full = selected.length >= TAG_LIMITS.perPerson

  const toggle = (tagId: string) =>
    onChange(
      selected.includes(tagId) ? selected.filter((id) => id !== tagId) : [...selected, tagId],
    )

  const create = () => {
    const tagId = useGraphStore.getState().addTag(query)
    if (tagId && !full) onChange([...selected, tagId])
    setQuery("")
  }

  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-1", className)}>
      {tags
        .filter((tag) => selected.includes(tag.id))
        .map((tag) => (
          <TagChip key={tag.id} tag={tag} />
        ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className="text-text-muted hover:text-text-main hover:bg-shade-2 data-[state=open]:bg-shade-2 data-[state=open]:text-text-main text-app-xs inline-flex h-6 cursor-pointer items-center gap-1 rounded-full px-2 transition-colors">
          <Plus className="size-3" aria-hidden="true" />
          {t("add")}
        </PopoverTrigger>
        <PopoverContent className="w-64">
          <Command shouldFilter={false} loop>
            <CommandInput
              value={query}
              maxLength={TAG_LIMITS.name}
              placeholder={t("search")}
              aria-label={t("search")}
              onValueChange={setQuery}
            />
            <CommandList>
              {shown.map((tag) => {
                const checked = selected.includes(tag.id)

                return (
                  <CommandItem
                    key={tag.id}
                    value={tag.id}
                    disabled={full && !checked}
                    className="data-[disabled=true]:text-text-muted data-[disabled=true]:cursor-default"
                    onSelect={() => toggle(tag.id)}
                  >
                    <TagDot color={tag.color} />
                    <bdi className="truncate">{tag.name}</bdi>
                    {checked && <Check className="ms-auto size-3.5 shrink-0" aria-hidden="true" />}
                  </CommandItem>
                )
              })}
              {canCreate && (
                <CommandItem value=":create" onSelect={create}>
                  <Plus className="text-text-muted size-3.5 shrink-0" aria-hidden="true" />
                  <bdi className="truncate">{t("create", { name: query.trim() })}</bdi>
                </CommandItem>
              )}
              <CommandEmpty>{t(tags.length > 0 ? "noMatches" : "empty")}</CommandEmpty>
            </CommandList>
          </Command>
          {full && (
            <p className="text-text-muted text-app-xs px-2.5 pt-2">
              {t("full", { limit: TAG_LIMITS.perPerson })}
            </p>
          )}
          {tags.length > 0 && (
            <button
              type="button"
              className="text-text-muted hover:text-text-main hover:bg-shade-2 text-app-sm mt-1.5 flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 transition-colors"
              onClick={() => {
                setOpen(false)
                setManaging(true)
              }}
            >
              <Settings2 className="size-3.5" aria-hidden="true" />
              {t("manage")}
            </button>
          )}
        </PopoverContent>
      </Popover>
      {managing && <TagManagerDialog onClose={() => setManaging(false)} />}
    </div>
  )
}
