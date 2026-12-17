"use client"

import { useMemo, useState } from "react"
import { useTranslations } from "next-intl"

import { Check, ChevronDown } from "lucide-react"

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { fold } from "@/lib/graph/search"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"

const SHOWN_LIMIT = 50

export function PersonPicker({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (personId: string) => void
}) {
  const t = useTranslations("QuickAdd")
  const navigationT = useTranslations("Navigation")
  const nodes = useGraphStore((state) => state.nodes)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const nameOf = (id: string) =>
    id === ME_NODE_ID ? t("myself") : (nodes.find((node) => node.id === id)?.label ?? "")
  const shown = useMemo(() => {
    const needle = fold(query)
    const others = nodes
      .filter((node) => node.id !== ME_NODE_ID && fold(node.label).includes(needle))
      .sort((first, second) => first.label.localeCompare(second.label))

    return [...(needle ? [] : [ME_NODE_ID]), ...others.map((node) => node.id)].slice(0, SHOWN_LIMIT)
  }, [nodes, query])

  const choose = (personId: string) => {
    onChange(personId)
    setOpen(false)
    setQuery("")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="bg-shade-2 hover:bg-shade-3 data-[state=open]:bg-shade-3 focus-visible:outline-text-muted flex h-9 w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-start transition-colors focus-visible:outline">
        <span className="text-text-muted shrink-0">{label}</span>
        <bdi className="ms-auto truncate">{nameOf(value)}</bdi>
        <ChevronDown className="text-text-muted size-4 shrink-0" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width)">
        <Command shouldFilter={false} loop>
          <CommandInput
            value={query}
            placeholder={t("searchPeople")}
            aria-label={t("searchPeople")}
            onValueChange={setQuery}
          />
          <CommandList>
            {shown.map((id) => (
              <CommandItem key={id} value={id} onSelect={() => choose(id)}>
                <bdi className="truncate">{nameOf(id)}</bdi>
                {id === value && <Check className="ms-auto size-3.5 shrink-0" aria-hidden="true" />}
              </CommandItem>
            ))}
            <CommandEmpty>{navigationT("noMatches")}</CommandEmpty>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
