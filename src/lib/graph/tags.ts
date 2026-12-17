import { z } from "zod"

import { fold } from "@/lib/graph/search"

import type { GraphEdge, GraphNode } from "@/lib/graph/structure"

export const TAG_COLORS = {
  coral: "#f07167",
  amber: "#f2b84b",
  lime: "#a3d977",
  teal: "#4cc9b0",
  sky: "#5fb3f0",
  indigo: "#8c9eff",
  violet: "#c084fc",
  pink: "#f472b6",
} as const

export const TAG_LIMITS = { tags: 24, perPerson: 8, name: 32 } as const

type TagColor = keyof typeof TAG_COLORS
export const TAG_COLOR_NAMES = Object.keys(TAG_COLORS) as [TagColor, ...TagColor[]]

export const TagSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(TAG_LIMITS.name),
  color: z.enum(TAG_COLOR_NAMES),
})

export type Tag = z.infer<typeof TagSchema>

export function findTag(tags: Tag[], name: string) {
  const key = fold(name)
  return tags.find((tag) => fold(tag.name) === key)
}

export function createTag(tags: Tag[], name: string): Tag | null {
  const trimmed = name.trim().slice(0, TAG_LIMITS.name)
  if (!trimmed || tags.length >= TAG_LIMITS.tags) return null

  const used = new Set(tags.map((tag) => tag.color))
  const color = TAG_COLOR_NAMES.find((candidate) => !used.has(candidate))
  const highest = Math.max(0, ...tags.map(({ id }) => Number(/^t(\d+)$/.exec(id)?.[1] ?? 0)))

  return {
    id: `t${highest + 1}`,
    name: trimmed,
    color: color ?? TAG_COLOR_NAMES[tags.length % TAG_COLOR_NAMES.length],
  }
}

export function keepKnownTags(tags: Tag[], tagIds: string[]) {
  const known = new Set(tags.map((tag) => tag.id))
  return [...new Set(tagIds)].filter((id) => known.has(id)).slice(0, TAG_LIMITS.perPerson)
}

export function getTagSpotlight(nodes: GraphNode[], edges: GraphEdge[], tagId: string) {
  const nodeIds = new Set(nodes.flatMap((node) => (node.tags?.includes(tagId) ? node.id : [])))
  if (nodeIds.size === 0) return null

  const edgeIds = new Set(
    edges.flatMap((edge) => (nodeIds.has(edge.source) && nodeIds.has(edge.target) ? edge.id : [])),
  )

  return { nodeIds, edgeIds }
}

export function countTagged(nodes: GraphNode[]) {
  const counts = new Map<string, number>()
  for (const id of nodes.flatMap((node) => node.tags ?? []))
    counts.set(id, (counts.get(id) ?? 0) + 1)

  return counts
}
