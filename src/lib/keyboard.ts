const TEXT_ENTRY_SELECTOR = "input:not([type=range]), textarea, [contenteditable=true]"

export function isTypingIn(target: EventTarget | null) {
  return target instanceof Element && target.closest(TEXT_ENTRY_SELECTOR) !== null
}

export type Shortcut = { keys: readonly string[]; group: ShortcutGroup; anywhere?: boolean }

export const SHORTCUT_GROUPS = ["people", "panels", "view", "general"] as const
export type ShortcutGroup = (typeof SHORTCUT_GROUPS)[number]

export const SHORTCUTS = {
  newPerson: { keys: ["n"], group: "people" },
  metSomeone: { keys: ["m"], group: "people" },
  search: { keys: ["mod+k"], group: "people", anywhere: true },
  analysis: { keys: ["a"], group: "panels" },
  act: { keys: ["p"], group: "panels" },
  history: { keys: ["h"], group: "panels" },
  focus: { keys: ["f"], group: "panels" },
  rings: { keys: ["r"], group: "view" },
  tags: { keys: ["t"], group: "view" },
  undo: { keys: ["mod+z"], group: "general" },
  redo: { keys: ["mod+shift+z", "mod+y"], group: "general" },
  shortcuts: { keys: ["mod+/", "shift+?"], group: "general", anywhere: true },
} as const satisfies Record<string, Shortcut>

export type ShortcutName = keyof typeof SHORTCUTS

const MODIFIER_LABELS = {
  apple: [
    ["shift", "⇧"],
    ["mod", "⌘"],
  ],
  other: [
    ["mod", "Ctrl"],
    ["shift", "Shift"],
  ],
} as const

export function isApplePlatform() {
  return /Mac|iPhone|iPad/.test(navigator.userAgent)
}

export function formatShortcut(name: ShortcutName, apple: boolean) {
  const parts = SHORTCUTS[name].keys[0].split("+")
  const modifiers = MODIFIER_LABELS[apple ? "apple" : "other"]
    .filter(([modifier]) => parts.includes(modifier))
    .map(([, label]) => label)

  return [...modifiers, parts.at(-1)!.toUpperCase()].join(apple ? "" : "+")
}
