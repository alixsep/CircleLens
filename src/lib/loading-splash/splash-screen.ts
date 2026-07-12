export const LOADING_SPLASH_TIMING = {
  minDurationMs: 2000,
  exitDurationMs: 900,
} as const

/** Translation keys used for randomized loading hints. */
export const LOADING_HINT_KEYS = [
  "addPerson",
  "editRelationship",
  "analyze",
  "exportBackup",
  "saveLayout",
  "editPerson",
] as const

export type LoadingHintKey = (typeof LOADING_HINT_KEYS)[number]

/** Localized copy needed by the client-only loading splash. */
export type LoadingSplashCopy = {
  ariaLabel: string
  screenReader: string
  title: string
  hints: Record<LoadingHintKey, string>
}

export const LOADING_GRAPH_CONFIG = {
  centerNode: {
    id: "circlelens",
  },
  centerConnections: {
    minDistance: 108,
    maxDistance: 174,
    distanceRatio: 0.144,
    distanceJitterRatio: 0.035,
    sideBalanceJitterRatio: 0.012,
    xJitterRatio: 0.012,
    yJitterRatio: 0.018,
    rightPairXJitterRatio: 0.008,
    leftYOffsetRatio: 0.035,
    upperYOffsetRatio: -0.11,
    lowerYOffsetRatio: 0.12,
    logoClearance: 58,
    centerExclusionRadius: 118,
    nodeAvoidanceRadius: 72,
  },
  focalNeighbors: {
    minDistance: 62,
    jitterRatio: 0.01,
    specs: [
      {
        id: "lens-left-neighbor-upper",
        sourceId: "lens-left",
        xOffsetRatio: -0.18,
        yOffsetRatio: -0.11,
        W: 2,
        S: 3,
        R: 1,
      },
      {
        id: "lens-left-neighbor-lower",
        sourceId: "lens-left",
        xOffsetRatio: -0.18,
        yOffsetRatio: 0.12,
        W: 4,
        S: 1,
        R: 3,
      },
      {
        id: "lens-right-upper-neighbor",
        sourceId: "lens-right-upper",
        xOffsetRatio: 0.19,
        yOffsetRatio: 0.09,
        W: 2,
        S: 4,
        R: 2,
      },
      {
        id: "lens-right-lower-neighbor",
        sourceId: "lens-right-lower",
        xOffsetRatio: 0.19,
        yOffsetRatio: -0.09,
        W: 3,
        S: 2,
        R: 4,
      },
    ],
  },
  backgroundNodes: {
    maxAttemptsPerNode: 18,
    density: {
      minViewportWidth: 360,
      fullViewportWidth: 1120,
      minScale: 0.34,
    },
    xMinRatio: -0.58,
    xMaxRatio: 0.58,
    yMinRatio: -0.5,
    yMaxRatio: 0.48,
    zones: [
      {
        id: "upper-left",
        count: 5,
        minCount: 2,
        xRatio: -0.42,
        yRatio: -0.34,
        xRadiusRatio: 0.16,
        yRadiusRatio: 0.13,
      },
      {
        id: "left-mid",
        count: 3,
        minCount: 1,
        xRatio: -0.5,
        yRatio: 0.04,
        xRadiusRatio: 0.12,
        yRadiusRatio: 0.18,
      },
      {
        id: "lower-left",
        count: 3,
        minCount: 1,
        xRatio: -0.32,
        yRatio: 0.34,
        xRadiusRatio: 0.18,
        yRadiusRatio: 0.11,
      },
      {
        id: "upper-right",
        count: 4,
        minCount: 1,
        xRatio: 0.34,
        yRatio: -0.34,
        xRadiusRatio: 0.2,
        yRadiusRatio: 0.13,
      },
      {
        id: "right-mid",
        count: 3,
        minCount: 1,
        xRatio: 0.5,
        yRatio: 0.04,
        xRadiusRatio: 0.12,
        yRadiusRatio: 0.18,
      },
      {
        id: "lower-right",
        count: 3,
        minCount: 1,
        xRatio: 0.3,
        yRatio: 0.34,
        xRadiusRatio: 0.18,
        yRadiusRatio: 0.11,
      },
      {
        id: "outer-sparse",
        count: 1,
        minCount: 0,
        xRatio: 0,
        yRatio: -0.02,
        xRadiusRatio: 0.52,
        yRadiusRatio: 0.42,
      },
    ],
  },
  backgroundEdges: {
    minDistance: 110,
    maxDistance: 280,
    maxDistanceRatio: 0.25,
    maxEdges: 31,
    minEdges: 12,
    density: {
      minViewportWidth: 360,
      fullViewportWidth: 1120,
      minScale: 0.44,
    },
    radialStepMin: 24,
    radialStepBias: 0.32,
    secondaryEvery: 2,
    diagonalBias: 0.2,
    diagonalMinRatio: 0.055,
  },
  seedOffsets: {
    focalNodes: 0x9e3779b9,
    focalNeighbors: 0x85ebca6b,
    backgroundNodes: 0xc2b2ae35,
  },
  canvas: {
    maxPixelRatio: 1.35,
    backgroundEdgeOpacity: 0.66,
    centerEdgeOpacity: 0.84,
    nodeOpacity: 0.44,
  },
} as const
