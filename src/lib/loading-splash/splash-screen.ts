export const LOADING_SPLASH_TIMING = { minDurationMs: 2000, exitDurationMs: 900 } as const

export const LOADING_HINT_KEYS = [
  "addPerson",
  "editRelationship",
  "analyze",
  "exportBackup",
  "saveLayout",
  "editPerson",
] as const

export type LoadingHintKey = (typeof LOADING_HINT_KEYS)[number]

export type LoadingSplashCopy = {
  ariaLabel: string
  screenReader: string
  title: string
  hints: Record<LoadingHintKey, string>
}
