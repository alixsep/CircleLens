import type { GraphRuntimeNode } from "@/lib/graph/structure"

export type NodeLookups = {
  nodeMap: Map<string, GraphRuntimeNode>
  nodeIndex: Map<string, number>
}

/**
 * Builds id-based node lookup tables for a single physics frame.
 *
 * @returns Maps for resolving edges to node objects and preserving each node's
 * original order for duplicate pair suppression.
 */
export function buildNodeLookups(nodes: GraphRuntimeNode[]): NodeLookups {
  const nodeMap = new Map<string, GraphRuntimeNode>()
  const nodeIndex = new Map<string, number>()

  for (let i = 0; i < nodes.length; i++) {
    nodeMap.set(nodes[i].id, nodes[i])
    nodeIndex.set(nodes[i].id, i)
  }

  return { nodeMap, nodeIndex }
}
