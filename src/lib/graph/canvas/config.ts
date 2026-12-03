export const ATTRIBUTE_COLORS = {
  W: "#e6398a",
  R: "#f4a261",
  S: "#6aaae9",
} as const

export const EDGE_RENDERING = {
  SELECTED_COLOR: "#fff",
  NOT_SELECTED_COLOR: "#3d3d3d",
  HIT_TOLERANCE: 8,

  TYPES: {
    1: {
      dash: [4, 16],
      width: 1,
    },
    2: {
      dash: [6, 6],
      width: 1.5,
    },
    3: {
      dash: [],
      width: 1.5,
    },
    4: {
      dash: [],
      width: 2.5,
    },
    5: {
      dash: [],
      width: 4,
    },
  },
} as const

export const CAMERA_MOTION = {
  GLIDE_MS: 90,
  SETTLE_DISTANCE: 0.5,
  SETTLE_ZOOM: 0.001,
} as const

export const ANALYSIS_RENDERING = {
  EDGE_LANE_OFFSET: 8,
  EDGE_PATH_AMPLITUDE: 2,
  EDGE_PATH_WAVELENGTH: 26,
  LANE_WIDTH: 1.8,
  NODE_RING_OFFSET: 5,
  NODE_RING_WIDTH: 1.5,
  MOTION_PERIOD_MS: 1800,
  REVEAL_MS: 700,
  RING_SWEEP_MS: 320,
  PULSE_SPEED: 0.24,
  PULSE_COLOR: "#ffffff",
  PULSE_GLOW: 10,
  PULSE_LENGTH: 34,
  PULSE_WIDTH: 2.4,
  PULSE_HEAD_RADIUS: 2.6,
  PULSE_REST_MS: 1100,
  RIPPLE_MS: 900,
  RIPPLE_GROWTH: 14,
  SPOTLIGHT_DIM_ALPHA: 0.2,
} as const

export const NODE_RENDERING = {
  BASE_RADIUS: 12,
  RING_WIDTH: 3,
  BORDER_WIDTH: 1.5,
  BORDER_COLOR: "#333",
  RING_BG: "#ffffff17",
  SELECTED_COLOR: "#fff",
  NOT_SELECTED_COLOR: "#1a1a1a",
  LABEL_SELECTED_COLOR: "#fff",
  LABEL_NOT_SELECTED_COLOR: "#999",
  LABEL_SIZE: 11,
  ME_LABEL_SIZE_MULTIPLIER: 1.455,
  ME_LABEL_COLOR: "#fff",
  ME_BADGE_COLOR: "#999",
  ME_BADGE_SIZE_MULTIPLIER: 0.55,
  ME_BADGE_GAP: 2,
  ME_BADGE_RAISE_MULTIPLIER: 0.65,
  RING_MAX_VALUE: 5,
  RING_SPACING: 6,
  SELECTED_GLOW_BLUR_INTENSITY: 8,
} as const
