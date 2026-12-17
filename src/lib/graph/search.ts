import type { Plan } from "@/lib/graph/plan"
import type { GraphNode } from "@/lib/graph/structure"
import type { Tag } from "@/lib/graph/tags"

const SEARCH_RESULT_LIMIT = 8
const EXCERPT_LEAD = 18
const EXCERPT_LENGTH = 72
const IGNORED = /[\p{Mark}\u0640\u200c\u200d]/gu
const LETTER_VARIANTS: Record<string, string> = { ي: "ی", ى: "ی", ك: "ک" }

type Excerpt = { before: string; match: string; after: string }
export type SearchHit<T> = {
  person: T
  field: "name" | "tag" | "note" | "history"
  rank: number
  excerpt?: Excerpt
}

function foldCharacter(character: string) {
  if (/\s/.test(character)) return " "

  const folded = character.normalize("NFKD").replace(IGNORED, "").toLocaleLowerCase()
  return LETTER_VARIANTS[folded] ?? folded
}

export function fold(text: string) {
  return Array.from(text, foldCharacter).join("").replace(/ +/g, " ").trim()
}

function findMatch(text: string, needle: string) {
  let folded = ""
  const origins: number[] = []
  let offset = 0

  for (const character of text) {
    for (const unit of foldCharacter(character)) {
      if (unit === " " && folded.endsWith(" ")) continue

      folded += unit
      origins.push(offset)
    }
    offset += character.length
  }

  const start = folded.indexOf(needle)
  if (start < 0) return null

  const end = start + needle.length
  return { start: origins[start], end: end < origins.length ? origins[end] : text.length }
}

function excerpt(text: string, { start, end }: { start: number; end: number }): Excerpt {
  const tidy = (part: string) => part.replace(/\s+/g, " ")
  const from = Math.max(0, start - EXCERPT_LEAD)
  const to = Math.min(text.length, from + EXCERPT_LENGTH)

  return {
    before: `${from > 0 ? "…" : ""}${tidy(text.slice(from, start)).trimStart()}`,
    match: tidy(text.slice(start, end)),
    after: `${tidy(text.slice(end, Math.max(end, to))).trimEnd()}${to < text.length ? "…" : ""}`,
  }
}

function findHit<T extends GraphNode>(
  person: T,
  texts: { tags: string[]; history: string[] },
  needle: string,
): SearchHit<T> | null {
  const name = findMatch(person.label, needle)
  if (name) return { person, field: "name", rank: name.start === 0 ? 0 : 1 }

  const fields = [
    { field: "tag", entries: texts.tags },
    { field: "note", entries: person.note ? [person.note] : [] },
    { field: "history", entries: texts.history },
  ] as const

  for (const [index, { field, entries }] of fields.entries()) {
    for (const entry of entries) {
      const match = findMatch(entry, needle)
      if (match) return { person, field, rank: 2 + index, excerpt: excerpt(entry, match) }
    }
  }

  return null
}

export function searchPeople<T extends GraphNode>(
  people: T[],
  { replies, tags }: { replies: Plan["replies"]; tags: Tag[] },
  query: string,
): SearchHit<T>[] {
  const needle = fold(query)
  if (!needle) return []

  const tagNames = new Map(tags.map((tag) => [tag.id, tag.name]))

  return people
    .flatMap((person) => {
      const texts = {
        tags: (person.tags ?? []).flatMap((id) => tagNames.get(id) ?? []),
        history: (replies[person.id] ?? []).toReversed().flatMap(({ note }) => note ?? []),
      }
      return findHit(person, texts, needle) ?? []
    })
    .sort(
      (first, second) =>
        first.rank - second.rank || first.person.label.localeCompare(second.person.label),
    )
    .slice(0, SEARCH_RESULT_LIMIT)
}
