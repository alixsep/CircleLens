"use client"

import { useHotkeys } from "react-hotkeys-hook"

import { isTypingIn, SHORTCUTS } from "@/lib/keyboard"

import type { Shortcut, ShortcutName } from "@/lib/keyboard"

const OVERLAY_SELECTOR = "[role=dialog], [role=menu]"

export function useShortcut(name: ShortcutName, run: () => void) {
  const { keys, anywhere = false }: Shortcut = SHORTCUTS[name]

  useHotkeys(keys, run, {
    useKey: true,
    enableOnFormTags: true,
    enableOnContentEditable: true,
    preventDefault: true,
    ignoreEventWhen: (event) =>
      !anywhere && (isTypingIn(event.target) || document.querySelector(OVERLAY_SELECTOR) !== null),
  })
}
