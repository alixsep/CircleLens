import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

export const SPLASH_GRAPH = {
  logo: {
    minDistance: 108,
    maxDistance: 174,
    distanceRatio: 0.144,
    distanceJitter: 0.035,
    sideJitter: 0.012,
    xJitter: 0.012,
    yJitter: 0.018,
    rightPairXJitter: 0.008,
    leftY: 0.035,
    upperY: -0.11,
    lowerY: 0.12,
    clearance: 58,
    exclusionRadius: 118,
    avoidanceRadius: 72,
  },
  neighbors: {
    minDistance: 62,
    jitter: 0.01,
    specs: [
      { source: 0, x: -0.18, y: -0.11, W: 2, S: 3, R: 1 },
      { source: 0, x: -0.18, y: 0.12, W: 4, S: 1, R: 3 },
      { source: 1, x: 0.19, y: 0.09, W: 2, S: 4, R: 2 },
      { source: 2, x: 0.19, y: -0.09, W: 3, S: 2, R: 4 },
    ],
  },
  background: {
    attemptsPerNode: 18,
    density: { minWidth: 360, fullWidth: 1120, minScale: 0.34 },
    bounds: { minX: -0.58, maxX: 0.58, minY: -0.5, maxY: 0.48 },
    zones: [
      { count: 5, minCount: 2, x: -0.42, y: -0.34, rx: 0.16, ry: 0.13 },
      { count: 3, minCount: 1, x: -0.5, y: 0.04, rx: 0.12, ry: 0.18 },
      { count: 3, minCount: 1, x: -0.32, y: 0.34, rx: 0.18, ry: 0.11 },
      { count: 4, minCount: 1, x: 0.34, y: -0.34, rx: 0.2, ry: 0.13 },
      { count: 3, minCount: 1, x: 0.5, y: 0.04, rx: 0.12, ry: 0.18 },
      { count: 3, minCount: 1, x: 0.3, y: 0.34, rx: 0.18, ry: 0.11 },
      { count: 1, minCount: 0, x: 0, y: -0.02, rx: 0.52, ry: 0.42 },
    ],
  },
  edges: {
    minDistance: 110,
    maxDistance: 280,
    maxDistanceRatio: 0.25,
    maxEdges: 31,
    minEdges: 12,
    density: { minWidth: 360, fullWidth: 1120, minScale: 0.44 },
    types: [2, 3, 1, 2, 3],
    radialStepMin: 24,
    radialStepBias: 0.32,
    secondaryEvery: 2,
    diagonalBias: 0.2,
    diagonalMinRatio: 0.055,
  },
  seedOffsets: { logo: 0x9e3779b9, neighbors: 0x85ebca6b, background: 0xc2b2ae35 },
  canvas: { maxPixelRatio: 1.35, edgeOpacity: 0.66, logoEdgeOpacity: 0.84, nodeOpacity: 0.44 },
} as const

type SplashScene = {
  center: GraphRuntimeNode
  nodes: GraphRuntimeNode[]
  edges: GraphEdge[]
  logoEdges: GraphEdge[]
}

type Random = () => number
type Metrics = Pick<GraphRuntimeNode, "W" | "S" | "R">
type Density = { minWidth: number; fullWidth: number; minScale: number }

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const jitter = (random: Random, magnitude: number) => (random() * 2 - 1) * magnitude
const distance = (a: GraphRuntimeNode, b: GraphRuntimeNode) => Math.hypot(b.x - a.x, b.y - a.y)

function seededRandom(seed: number): Random {
  let state = seed >>> 0

  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0
    return state / 2 ** 32
  }
}

function createNode(id: string, x: number, y: number, metrics: Metrics): GraphRuntimeNode {
  return { id, label: "", x, y, vx: 0, vy: 0, ...metrics }
}

function createEdge(id: string, source: string, target: string, type: GraphEdge["type"]) {
  return { id, source, target, type, leverage: { sourceToTarget: 0, targetToSource: 0 } }
}

function scaledCount(count: number, minCount: number, width: number, density: Density) {
  const progress = (width - density.minWidth) / (density.fullWidth - density.minWidth)
  const scale = density.minScale + (1 - density.minScale) * clamp(progress, 0, 1)

  return Math.max(minCount, Math.round(count * scale))
}

function isClear(node: GraphRuntimeNode, others: GraphRuntimeNode[], minDistance: number) {
  return others.every((other) => distance(node, other) >= minDistance)
}

function createLogoNodes(width: number, height: number, random: Random) {
  const config = SPLASH_GRAPH.logo
  const scale = Math.min(width, height)
  const reach = clamp(width * config.distanceRatio, config.minDistance, config.maxDistance)
  const balanced = reach * (1 + jitter(random, config.distanceJitter))
  const side = scale * jitter(random, config.sideJitter)
  const rightX = balanced + side + jitter(random, scale * config.xJitter)
  const y = (ratio: number) => height * ratio + jitter(random, scale * config.yJitter)

  return [
    createNode(
      "logo-left",
      -balanced + side + jitter(random, scale * config.xJitter),
      y(config.leftY),
      {
        W: 4,
        S: 2,
        R: 3,
      },
    ),
    createNode(
      "logo-upper",
      rightX + jitter(random, scale * config.rightPairXJitter),
      y(config.upperY),
      {
        W: 3,
        S: 4,
        R: 2,
      },
    ),
    createNode(
      "logo-lower",
      rightX + jitter(random, scale * config.rightPairXJitter),
      y(config.lowerY),
      {
        W: 2,
        S: 3,
        R: 4,
      },
    ),
  ]
}

function createNeighborNodes(
  width: number,
  height: number,
  logoNodes: GraphRuntimeNode[],
  random: Random,
) {
  const { jitter: spread, specs } = SPLASH_GRAPH.neighbors
  const scale = Math.min(width, height)

  return specs.map(({ source, x, y, ...metrics }, index) =>
    createNode(
      `neighbor-${index}`,
      logoNodes[source].x + scale * (x + jitter(random, spread)),
      logoNodes[source].y + scale * (y + jitter(random, spread)),
      metrics,
    ),
  )
}

function createBackgroundNodes(
  width: number,
  height: number,
  protectedNodes: GraphRuntimeNode[],
  random: Random,
) {
  const { attemptsPerNode, density, bounds, zones } = SPLASH_GRAPH.background
  const { exclusionRadius, avoidanceRadius } = SPLASH_GRAPH.logo
  const [center] = protectedNodes
  const nodes: GraphRuntimeNode[] = []
  const metric = () => Math.floor(1 + 5 * random())

  for (const zone of zones) {
    const count = scaledCount(zone.count, zone.minCount, width, density)

    for (
      let attempt = 0, placed = 0;
      placed < count && attempt < count * attemptsPerNode;
      attempt += 1
    ) {
      const angle = random() * Math.PI * 2
      const radius = Math.sqrt(random())
      const x = clamp(zone.x + Math.cos(angle) * zone.rx * radius, bounds.minX, bounds.maxX)
      const y = clamp(zone.y + Math.sin(angle) * zone.ry * radius, bounds.minY, bounds.maxY)
      const node = createNode(`background-${nodes.length}`, x * width, y * height, {
        W: metric(),
        S: metric(),
        R: metric(),
      })

      if (
        distance(node, center) >= exclusionRadius &&
        isClear(node, protectedNodes, avoidanceRadius) &&
        isClear(node, nodes, avoidanceRadius)
      ) {
        nodes.push(node)
        placed += 1
      }
    }
  }

  return nodes
}

/** Links each node inward toward the logo, preferring diagonal steps over a flat nearest-neighbor web. */
function createBackgroundEdges(nodes: GraphRuntimeNode[], width: number, height: number) {
  const config = SPLASH_GRAPH.edges
  const maxDistance = clamp(
    Math.hypot(width, height) * config.maxDistanceRatio,
    config.minDistance,
    config.maxDistance,
  )
  const maxEdges = scaledCount(config.maxEdges, config.minEdges, width, config.density)
  const diagonalMin = Math.min(width, height) * config.diagonalMinRatio
  const keys = new Set<string>()
  const edges: GraphEdge[] = []
  const radial = nodes
    .map((node) => ({ node, radius: Math.hypot(node.x, node.y) }))
    .sort((a, b) => a.radius - b.radius)

  const link = (source: GraphRuntimeNode, target: GraphRuntimeNode) => {
    const key = [source.id, target.id].sort().join(":")
    if (keys.has(key) || edges.length >= maxEdges) return

    keys.add(key)
    edges.push(
      createEdge(
        `edge-${edges.length}`,
        source.id,
        target.id,
        config.types[edges.length % config.types.length],
      ),
    )
  }

  radial.forEach((outer, index) => {
    const candidates = radial
      .filter(
        (inner) => inner.node !== outer.node && inner.radius <= outer.radius - config.radialStepMin,
      )
      .map((inner) => {
        const gap = distance(outer.node, inner.node)
        const vertical = Math.min(Math.abs(inner.node.y - outer.node.y), maxDistance / 2)

        return {
          node: inner.node,
          gap,
          score:
            gap -
            (outer.radius - inner.radius) * config.radialStepBias -
            vertical * config.diagonalBias,
        }
      })
      .filter(({ gap }) => gap <= maxDistance)
      .sort((a, b) => a.score - b.score)
    const [first] = candidates

    if (first) link(first.node, outer.node)
    if (index % config.secondaryEvery !== 0) return

    const diagonal = candidates.find(
      ({ node }) => node !== first?.node && Math.abs(node.y - outer.node.y) > diagonalMin,
    )
    if (diagonal) link(diagonal.node, outer.node)
  })

  return edges
}

/** The same viewport and seed always produce the same scene, so resizing never reshuffles it. */
export function createSplashScene(width: number, height: number, seed: number): SplashScene {
  const { seedOffsets, neighbors } = SPLASH_GRAPH
  const center = createNode("center", 0, 0, { W: 5, S: 5, R: 5 })
  const logoNodes = createLogoNodes(width, height, seededRandom(seed + seedOffsets.logo))
  const neighborNodes: GraphRuntimeNode[] = []

  for (const node of createNeighborNodes(
    width,
    height,
    logoNodes,
    seededRandom(seed + seedOffsets.neighbors),
  )) {
    if (isClear(node, [center, ...logoNodes, ...neighborNodes], neighbors.minDistance)) {
      neighborNodes.push(node)
    }
  }

  const protectedNodes = [center, ...logoNodes, ...neighborNodes]
  const backgroundNodes = createBackgroundNodes(
    width,
    height,
    protectedNodes,
    seededRandom(seed + seedOffsets.background),
  )
  const nodes = [...logoNodes, ...neighborNodes, ...backgroundNodes]

  return {
    center,
    nodes,
    edges: createBackgroundEdges(nodes, width, height),
    logoEdges: ([3, 4, 2] as const).map((type, index) =>
      createEdge(`logo-${index}`, center.id, logoNodes[index].id, type),
    ),
  }
}
