import { formatShortcut, isApplePlatform } from "@/lib/keyboard"
import { cn } from "@/lib/utils"

import type { ShortcutName } from "@/lib/keyboard"

export function ShortcutKeys({ name, className }: { name: ShortcutName; className?: string }) {
  return (
    <kbd className={cn("font-sans tracking-wide", className)} dir="ltr">
      {formatShortcut(name, isApplePlatform())}
    </kbd>
  )
}
