"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"

import { Crosshair, History, Search, StickyNote, Tag } from "lucide-react"

import { useFocusOn } from "@/components/focus/use-focus"
import { MiniNodeVisual } from "@/components/graph/mini-node-visual"
import { IconButton } from "@/components/ui/icon-button"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { searchPeople } from "@/lib/graph/search"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { SearchHit } from "@/lib/graph/search"
import type { GraphNode, GraphRuntimeNode } from "@/lib/graph/structure"
import type { KeyboardEvent } from "react"

const EXCERPT_ICONS = { tag: Tag, note: StickyNote, history: History }

function Excerpt({ hit }: { hit: SearchHit<GraphNode> }) {
  if (!hit.excerpt || hit.field === "name") return null

  const Icon = EXCERPT_ICONS[hit.field]
  const { before, match, after } = hit.excerpt

  return (
    <span className="text-text-muted text-app-xs flex min-w-0 items-center gap-1">
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <bdi className="truncate">
        {before}
        <mark className="text-text-main bg-transparent font-semibold">{match}</mark>
        {after}
      </bdi>
    </span>
  )
}

export function PersonSearch() {
  const t = useTranslations("Navigation")
  const actionsT = useTranslations("Actions")
  const nodes = useGraphStore((state) => state.nodes)
  const replies = useGraphStore((state) => state.plan.replies)
  const tags = useGraphStore((state) => state.tags)
  const revealNode = useGraphStore((state) => state.revealNode)
  const openView = useWorkspaceStore((state) => state.openView)
  const focusOn = useFocusOn()
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const [query, setQuery] = useState("")
  const [isFocused, setIsFocused] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const results = useMemo(
    () => searchPeople(nodes, { replies, tags }, query),
    [nodes, replies, tags, query],
  )
  const activeHit = results.at(activeIndex)
  const isOpen = isFocused && query.trim() !== ""

  useEffect(() => {
    const focusOnShortcut = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return

      event.preventDefault()
      inputRef.current?.focus()
    }

    window.addEventListener("keydown", focusOnShortcut)
    return () => window.removeEventListener("keydown", focusOnShortcut)
  }, [])

  const close = () => {
    setQuery("")
    inputRef.current?.blur()
  }

  const reveal = ({ person, field }: SearchHit<GraphRuntimeNode>) => {
    revealNode(person.id)
    openView(field === "history" ? "history" : "selection")
    close()
  }

  const focus = (person: GraphNode) => {
    if (person.id === ME_NODE_ID) return

    focusOn({ personId: person.id })
    close()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]

    if (step && results.length) {
      event.preventDefault()
      setActiveIndex((index) => (index + step + results.length) % results.length)
    } else if (event.key === "Enter" && activeHit) {
      if (event.shiftKey) focus(activeHit.person)
      else reveal(activeHit)
    } else if (event.key === "Escape") {
      close()
    }
  }

  return (
    <Popover open={isOpen}>
      <PopoverAnchor asChild>
        <div className="bg-shade-2 focus-within:bg-shade-3 text-text-muted max-sm:not-focus-within:hover:text-text-main relative z-10 h-7 w-32 rounded-lg transition-[width,background-color,color] max-sm:w-7.5 max-sm:not-focus-within:bg-transparent max-sm:focus-within:w-40 md:w-44">
          <Search
            className="pointer-events-none absolute inset-s-2 top-1/2 size-3.5 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-label={t("search")}
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeHit && `${listId}-${activeHit.person.id}`}
            placeholder={t("search")}
            value={query}
            className="text-text-main text-app-sm placeholder:text-text-muted size-full rounded-lg bg-transparent ps-7 pe-2 outline-none max-sm:not-focus:placeholder:text-transparent [&::-webkit-search-cancel-button]:hidden"
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
          />
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="end"
        className="w-64 min-w-(--radix-popover-trigger-width) p-1.5 ring-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {results.length ? (
          <ul id={listId} role="listbox" aria-label={t("search")}>
            {results.map((hit, index) => {
              const { person } = hit

              return (
                <li
                  key={person.id}
                  id={`${listId}-${person.id}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={cn(
                    "group/option text-app-sm flex min-h-8 cursor-pointer items-center gap-2 rounded-lg py-1 ps-2.5 pe-1",
                    index === activeIndex && "bg-shade-2",
                  )}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => reveal(hit)}
                >
                  <MiniNodeVisual node={person} className="size-4 shrink-0" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{person.label}</span>
                    <Excerpt hit={hit} />
                  </span>
                  {person.id !== ME_NODE_ID && (
                    <IconButton
                      icon={Crosshair}
                      iconClassName="size-3.5"
                      label={actionsT("focusOn", { person: person.label })}
                      tabIndex={-1}
                      aria-keyshortcuts="Shift+Enter"
                      className="size-6 rounded-md opacity-0 transition-[opacity,color,background-color] group-aria-selected/option:opacity-100"
                      onClick={(event) => {
                        event.stopPropagation()
                        focus(person)
                      }}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p id={listId} className="text-text-muted text-app-sm px-2.5 py-2">
            {t("noMatches")}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
