"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"

import { Crosshair, Search } from "lucide-react"

import { useFocusOn } from "@/components/focus/use-focus"
import { MiniNodeVisual } from "@/components/graph/mini-node-visual"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { searchPeople } from "@/lib/graph/search"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { GraphNode } from "@/lib/graph/structure"
import type { KeyboardEvent } from "react"

export function PersonSearch() {
  const t = useTranslations("Navigation")
  const actionsT = useTranslations("Actions")
  const nodes = useGraphStore((state) => state.nodes)
  const revealNode = useGraphStore((state) => state.revealNode)
  const openSelection = useWorkspaceStore((state) => state.openSelection)
  const focusOn = useFocusOn()
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const [query, setQuery] = useState("")
  const [isFocused, setIsFocused] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const results = useMemo(() => searchPeople(nodes, query), [nodes, query])
  const activePerson = results.at(activeIndex)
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

  const reveal = (person: GraphNode) => {
    revealNode(person.id)
    openSelection()
    close()
  }

  const focus = (person: GraphNode) => {
    if (person.id === ME_NODE_ID) return

    focusOn(person)
    close()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]

    if (step && results.length) {
      event.preventDefault()
      setActiveIndex((index) => (index + step + results.length) % results.length)
    } else if (event.key === "Enter" && activePerson) {
      if (event.shiftKey) focus(activePerson)
      else reveal(activePerson)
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
            aria-activedescendant={activePerson && `${listId}-${activePerson.id}`}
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
        className="w-56 min-w-(--radix-popover-trigger-width) p-1.5 ring-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {results.length ? (
          <ul id={listId} role="listbox" aria-label={t("search")}>
            {results.map((person, index) => (
              <li
                key={person.id}
                id={`${listId}-${person.id}`}
                role="option"
                aria-selected={index === activeIndex}
                className={cn(
                  "group/option text-app-sm flex h-8 cursor-pointer items-center gap-2 rounded-lg ps-2.5 pe-1",
                  index === activeIndex && "bg-shade-2",
                )}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => reveal(person)}
              >
                <MiniNodeVisual node={person} className="size-4 shrink-0" />
                <span className="flex-1 truncate">{person.label}</span>
                {person.id !== ME_NODE_ID && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label={actionsT("focusOn", { person: person.label })}
                        aria-keyshortcuts="Shift+Enter"
                        className="text-text-muted hover:text-text-main hover:bg-shade-3 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-0 transition-[opacity,color,background-color] group-aria-selected/option:opacity-100"
                        onClick={(event) => {
                          event.stopPropagation()
                          focus(person)
                        }}
                      >
                        <Crosshair className="size-3.5" aria-hidden="true" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{actionsT("focusOn", { person: person.label })}</TooltipContent>
                  </Tooltip>
                )}
              </li>
            ))}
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
