import { cn } from "@/lib/utils"

import type { ComponentPropsWithoutRef } from "react"

const FIELD_CLASS_NAME =
  "text-text-main bg-shade-2 focus:bg-shade-3 min-h-0 rounded-lg px-2.5 shadow-none transition-colors outline-none"

/** App-styled text input that preserves native input behavior and props. */
export function TextInput({ className, ...props }: ComponentPropsWithoutRef<"input">) {
  return <input className={cn(FIELD_CLASS_NAME, "inline-block h-9 py-1", className)} {...props} />
}

export function TextArea({ className, ...props }: ComponentPropsWithoutRef<"textarea">) {
  return (
    <textarea
      className={cn(
        FIELD_CLASS_NAME,
        "block resize-none scrollbar-thin py-2 leading-relaxed [unicode-bidi:plaintext]",
        className,
      )}
      {...props}
    />
  )
}
