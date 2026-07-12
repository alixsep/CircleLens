import { LOADING_GRAPH_CONFIG } from "./splash-screen"

import type { Camera, GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

/** Procedural graph scene used by the branded loading splash. */
export type LoadingGraphScene = {
  camera: Camera
  centerNode: GraphRuntimeNode
  visibleNodes: GraphRuntimeNode[]
  allNodes: GraphRuntimeNode[]
  backgroundEdges: GraphEdge[]
  centerEdges: GraphEdge[]
}

type BackgroundNodeZone = (typeof LOADING_GRAPH_CONFIG.backgroundNodes.zones)[number]
type FocalNeighborSpec = (typeof LOADING_GRAPH_CONFIG.focalNeighbors.specs)[number]
type ViewportDensityConfig = {
  readonly minViewportWidth: number
  readonly fullViewportWidth: number
  readonly minScale: number
}

const BACKGROUND_EDGE_TYPES = [2, 3, 1, 2, 3] as const

/** Creates a static display node for the splash graph. */
function createNode(
  id: string,
  x: number,
  y: number,
  attributes: Pick<GraphRuntimeNode, "W" | "S" | "R">,
): GraphRuntimeNode {
  return {
    id,
    label: "",
    vx: 0,
    vy: 0,
    x,
    y,
    ...attributes,
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

/** Returns a deterministic pseudo-random generator for repeatable splash layout. */
function createSeededRandom(seed: number) {
  let state = seed

  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0
    return state / 2 ** 32
  }
}

function getRandomRange(random: () => number, min: number, max: number) {
  return min + (max - min) * random()
}

function getRandomOffset(random: () => number, magnitude: number) {
  return (random() * 2 - 1) * magnitude
}

function getRandomAttribute(random: () => number) {
  return Math.floor(getRandomRange(random, 1, 6))
}

function getSeedWithOffset(seed: number, offset: number) {
  return (seed + offset) >>> 0
}

/** Scales graph density down on narrow viewports while preserving a minimum scene. */
function getViewportDensityScale(width: number, config: ViewportDensityConfig) {
  const viewportProgress =
    (width - config.minViewportWidth) / (config.fullViewportWidth - config.minViewportWidth)

  return config.minScale + (1 - config.minScale) * clamp(viewportProgress, 0, 1)
}

function getResponsiveCount(count: number, minCount: number, scale: number) {
  return Math.max(minCount, Math.round(count * scale))
}

function createRandomNode(
  id: string,
  random: () => number,
  width: number,
  height: number,
  xRatio: number,
  yRatio: number,
) {
  return createNode(id, xRatio * width, yRatio * height, {
    W: getRandomAttribute(random),
    S: getRandomAttribute(random),
    R: getRandomAttribute(random),
  })
}

function getEdgeKey(source: string, target: string) {
  return source < target ? `${source}:${target}` : `${target}:${source}`
}

function getDistance(source: GraphRuntimeNode, target: GraphRuntimeNode) {
  return Math.hypot(target.x - source.x, target.y - source.y)
}

function getRadialDistance(node: GraphRuntimeNode) {
  return Math.hypot(node.x, node.y)
}

/** Removes nodes that would visually collide with protected or already-kept nodes. */
function removeOverlappingNodes(
  nodes: GraphRuntimeNode[],
  protectedNodes: GraphRuntimeNode[],
  minDistance: number,
) {
  const keptNodes: GraphRuntimeNode[] = []

  for (const node of nodes) {
    const isClearOfProtectedNodes = protectedNodes.every(
      (protectedNode) => getDistance(node, protectedNode) >= minDistance,
    )
    const isClearOfKeptNodes = keptNodes.every(
      (keptNode) => getDistance(node, keptNode) >= minDistance,
    )

    if (isClearOfProtectedNodes && isClearOfKeptNodes) {
      keptNodes.push(node)
    }
  }

  return keptNodes
}

/** Creates the prominent nodes that visually connect the logo to the graph field. */
function createFocalConnectionNodes(width: number, height: number, seed: number) {
  const config = LOADING_GRAPH_CONFIG.centerConnections
  const random = createSeededRandom(seed)
  const localScale = Math.min(width, height)
  const connectionDistance = clamp(
    width * config.distanceRatio,
    config.minDistance,
    config.maxDistance,
  )
  const balancedDistance =
    connectionDistance * (1 + getRandomOffset(random, config.distanceJitterRatio))
  const sideBalanceOffset = localScale * getRandomOffset(random, config.sideBalanceJitterRatio)
  const focalXJitter = localScale * config.xJitterRatio
  const focalYJitter = localScale * config.yJitterRatio
  const rightPairXJitter = localScale * config.rightPairXJitterRatio
  const rightBaseX = balancedDistance + sideBalanceOffset + getRandomOffset(random, focalXJitter)

  const leftConnectionNode = createNode(
    "lens-left",
    -balancedDistance + sideBalanceOffset + getRandomOffset(random, focalXJitter),
    height * config.leftYOffsetRatio + getRandomOffset(random, focalYJitter),
    { W: 4, S: 2, R: 3 },
  )

  const upperRightConnectionNode = createNode(
    "lens-right-upper",
    rightBaseX + getRandomOffset(random, rightPairXJitter),
    height * config.upperYOffsetRatio + getRandomOffset(random, focalYJitter),
    { W: 3, S: 4, R: 2 },
  )

  const lowerRightConnectionNode = createNode(
    "lens-right-lower",
    rightBaseX + getRandomOffset(random, rightPairXJitter),
    height * config.lowerYOffsetRatio + getRandomOffset(random, focalYJitter),
    { W: 2, S: 3, R: 4 },
  )

  return [leftConnectionNode, upperRightConnectionNode, lowerRightConnectionNode] as const
}

function createFocalNeighborNode(
  spec: FocalNeighborSpec,
  sourceNode: GraphRuntimeNode,
  random: () => number,
  localScale: number,
) {
  const config = LOADING_GRAPH_CONFIG.focalNeighbors

  return createNode(
    spec.id,
    sourceNode.x + localScale * (spec.xOffsetRatio + getRandomOffset(random, config.jitterRatio)),
    sourceNode.y + localScale * (spec.yOffsetRatio + getRandomOffset(random, config.jitterRatio)),
    { W: spec.W, S: spec.S, R: spec.R },
  )
}

/** Generates smaller nearby nodes attached to focal connection nodes. */
function createFocalNeighborNodes(
  width: number,
  height: number,
  focalNodes: readonly GraphRuntimeNode[],
  seed: number,
) {
  const random = createSeededRandom(seed)
  const focalNodeMap = new Map(focalNodes.map((node) => [node.id, node]))
  const localScale = Math.min(width, height)

  return LOADING_GRAPH_CONFIG.focalNeighbors.specs.flatMap((spec) => {
    const sourceNode = focalNodeMap.get(spec.sourceId)
    if (!sourceNode) return []

    return [createFocalNeighborNode(spec, sourceNode, random, localScale)]
  })
}

/**
 * Fills configured background zones with random-looking nodes.
 *
 * @remarks
 * Placement is attempted a bounded number of times per zone so very small
 * viewports can gracefully produce fewer nodes instead of stalling.
 */
function createBackgroundNodes(
  width: number,
  height: number,
  protectedNodes: GraphRuntimeNode[],
  seed: number,
) {
  const config = LOADING_GRAPH_CONFIG.backgroundNodes
  const random = createSeededRandom(seed)
  const nodes: GraphRuntimeNode[] = []
  const nodeDensityScale = getViewportDensityScale(width, config.density)

  const createZoneNode = (zone: BackgroundNodeZone) => {
    const angle = random() * Math.PI * 2
    const radius = Math.sqrt(random())
    const xRatio = clamp(
      zone.xRatio + Math.cos(angle) * zone.xRadiusRatio * radius,
      config.xMinRatio,
      config.xMaxRatio,
    )
    const yRatio = clamp(
      zone.yRatio + Math.sin(angle) * zone.yRadiusRatio * radius,
      config.yMinRatio,
      config.yMaxRatio,
    )

    return createRandomNode(
      `g${String(nodes.length + 1).padStart(2, "0")}`,
      random,
      width,
      height,
      xRatio,
      yRatio,
    )
  }

  const canPlaceNode = (node: GraphRuntimeNode) => {
    const isOutsideCenter =
      getDistance(node, protectedNodes[0]) >=
      LOADING_GRAPH_CONFIG.centerConnections.centerExclusionRadius
    const isClearOfProtectedNodes = protectedNodes.every(
      (protectedNode) =>
        getDistance(node, protectedNode) >=
        LOADING_GRAPH_CONFIG.centerConnections.nodeAvoidanceRadius,
    )
    const isClearOfGeneratedNodes = nodes.every(
      (keptNode) =>
        getDistance(node, keptNode) >= LOADING_GRAPH_CONFIG.centerConnections.nodeAvoidanceRadius,
    )

    return isOutsideCenter && isClearOfProtectedNodes && isClearOfGeneratedNodes
  }

  for (const zone of config.zones) {
    const zoneCount = getResponsiveCount(zone.count, zone.minCount, nodeDensityScale)
    const maxAttempts = zoneCount * config.maxAttemptsPerNode
    let placedCount = 0

    for (let attempt = 0; placedCount < zoneCount && attempt < maxAttempts; attempt += 1) {
      const node = createZoneNode(zone)

      if (canPlaceNode(node)) {
        nodes.push(node)
        placedCount += 1
      }
    }
  }

  return nodes
}

/**
 * Connects background nodes inward to create a subtle network texture.
 *
 * @remarks
 * Candidates are biased by radial progress toward the center and diagonal
 * variety, which avoids a flat nearest-neighbor web.
 */
function createBackgroundEdges(
  nodes: GraphRuntimeNode[],
  width: number,
  height: number,
): GraphEdge[] {
  const config = LOADING_GRAPH_CONFIG.backgroundEdges
  const maxDistance = clamp(
    Math.hypot(width, height) * config.maxDistanceRatio,
    config.minDistance,
    config.maxDistance,
  )
  const edgeKeys = new Set<string>()
  const edges: GraphEdge[] = []
  const edgeDensityScale = getViewportDensityScale(width, config.density)
  const maxEdges = getResponsiveCount(config.maxEdges, config.minEdges, edgeDensityScale)
  const radialNodes = nodes
    .map((node) => ({
      node,
      radialDistance: getRadialDistance(node),
    }))
    .sort((a, b) => a.radialDistance - b.radialDistance)

  const addEdge = (source: GraphRuntimeNode, target: GraphRuntimeNode) => {
    const edgeKey = getEdgeKey(source.id, target.id)
    if (edgeKeys.has(edgeKey) || edges.length >= maxEdges) return

    edgeKeys.add(edgeKey)
    edges.push({
      id: `ge${String(edges.length + 1).padStart(2, "0")}`,
      source: source.id,
      target: target.id,
      type: BACKGROUND_EDGE_TYPES[edges.length % BACKGROUND_EDGE_TYPES.length],
      leverage: { sourceToTarget: 0, targetToSource: 0 },
    })
  }

  radialNodes.forEach((source, index) => {
    const candidates = radialNodes
      .filter(
        (target) =>
          target.node.id !== source.node.id &&
          target.radialDistance <= source.radialDistance - config.radialStepMin,
      )
      .map((target) => ({
        node: target.node,
        distance: getDistance(source.node, target.node),
        radialStep: source.radialDistance - target.radialDistance,
        verticalDistance: Math.abs(target.node.y - source.node.y),
      }))
      .filter(({ distance }) => distance <= maxDistance)
      .sort((a, b) => {
        const scoreA =
          a.distance -
          a.radialStep * config.radialStepBias -
          Math.min(a.verticalDistance, maxDistance / 2) * config.diagonalBias
        const scoreB =
          b.distance -
          b.radialStep * config.radialStepBias -
          Math.min(b.verticalDistance, maxDistance / 2) * config.diagonalBias

        return scoreA - scoreB
      })

    const firstCandidate = candidates[0]
    if (firstCandidate) {
      addEdge(firstCandidate.node, source.node)
    }

    if (index % config.secondaryEvery === 0) {
      const diagonalMinDistance = Math.min(width, height) * config.diagonalMinRatio
      const diagonalCandidate = candidates.find(
        ({ node }) =>
          firstCandidate?.node.id !== node.id &&
          Math.abs(node.y - source.node.y) > diagonalMinDistance,
      )

      if (diagonalCandidate) {
        addEdge(diagonalCandidate.node, source.node)
      }
    }
  })

  return edges
}

/**
 * Builds a deterministic loading graph for a viewport and seed.
 *
 * @remarks
 * The same seed and dimensions always produce the same scene, which prevents
 * hydration-adjacent flicker while still allowing a fresh scene per splash.
 */
export function createLoadingGraphScene(
  width: number,
  height: number,
  seed: number,
): LoadingGraphScene {
  const centerNode = createNode(LOADING_GRAPH_CONFIG.centerNode.id, 0, 0, {
    W: 5,
    S: 5,
    R: 5,
  })

  const [leftConnectionNode, upperRightConnectionNode, lowerRightConnectionNode] =
    createFocalConnectionNodes(
      width,
      height,
      getSeedWithOffset(seed, LOADING_GRAPH_CONFIG.seedOffsets.focalNodes),
    )
  const focalNodes = [
    leftConnectionNode,
    upperRightConnectionNode,
    lowerRightConnectionNode,
  ] as const

  const focalNeighborNodes = removeOverlappingNodes(
    createFocalNeighborNodes(
      width,
      height,
      focalNodes,
      getSeedWithOffset(seed, LOADING_GRAPH_CONFIG.seedOffsets.focalNeighbors),
    ),
    [centerNode, ...focalNodes],
    LOADING_GRAPH_CONFIG.focalNeighbors.minDistance,
  )

  const protectedNodes = [
    centerNode,
    leftConnectionNode,
    upperRightConnectionNode,
    lowerRightConnectionNode,
    ...focalNeighborNodes,
  ]

  const backgroundNodes = removeOverlappingNodes(
    createBackgroundNodes(
      width,
      height,
      protectedNodes,
      getSeedWithOffset(seed, LOADING_GRAPH_CONFIG.seedOffsets.backgroundNodes),
    ),
    protectedNodes,
    LOADING_GRAPH_CONFIG.centerConnections.nodeAvoidanceRadius,
  )

  const visibleNodes = [
    leftConnectionNode,
    upperRightConnectionNode,
    lowerRightConnectionNode,
    ...focalNeighborNodes,
    ...backgroundNodes,
  ]
  const allNodes = [...visibleNodes, centerNode]

  return {
    camera: { x: 0, y: 0, zoom: 1 },
    centerNode,
    visibleNodes,
    allNodes,
    backgroundEdges: createBackgroundEdges(visibleNodes, width, height),
    centerEdges: [
      {
        id: "lens-left-circlelens",
        source: centerNode.id,
        target: leftConnectionNode.id,
        type: 3,
        leverage: { sourceToTarget: 0, targetToSource: 0 },
      },
      {
        id: "lens-right-upper-circlelens",
        source: centerNode.id,
        target: upperRightConnectionNode.id,
        type: 4,
        leverage: { sourceToTarget: 0, targetToSource: 0 },
      },
      {
        id: "lens-right-lower-circlelens",
        source: centerNode.id,
        target: lowerRightConnectionNode.id,
        type: 2,
        leverage: { sourceToTarget: 0, targetToSource: 0 },
      },
    ],
  }
}
