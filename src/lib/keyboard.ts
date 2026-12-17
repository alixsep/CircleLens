const TEXT_ENTRY_SELECTOR = "input:not([type=range]), textarea, [contenteditable=true]"

export function isTypingIn(target: EventTarget | null) {
  return target instanceof Element && target.closest(TEXT_ENTRY_SELECTOR) !== null
}
