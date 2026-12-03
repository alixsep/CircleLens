import type { GraphNode } from "@/lib/graph/structure"

export const SEARCH_RESULT_LIMIT = 6

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .toLocaleLowerCase()
    .trim()

export function searchPeople<T extends GraphNode>(people: T[], query: string): T[] {
  const needle = fold(query)
  if (!needle) return []

  return people
    .map((person) => ({ person, index: fold(person.label).indexOf(needle) }))
    .filter(({ index }) => index >= 0)
    .sort(
      (first, second) =>
        Number(first.index > 0) - Number(second.index > 0) ||
        first.person.label.localeCompare(second.person.label),
    )
    .slice(0, SEARCH_RESULT_LIMIT)
    .map(({ person }) => person)
}
