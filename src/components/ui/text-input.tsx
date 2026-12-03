import type { ComponentPropsWithoutRef } from "react"

type TextInputProps = ComponentPropsWithoutRef<"input">

/** App-styled text input that preserves native input behavior and props. */
export function TextInput({ className, ...props }: TextInputProps) {
  return (
    <input
      className={[
        "text-text-main bg-shade-2 focus:bg-shade-3 inline-block h-9 min-h-0 rounded-lg px-2.5 py-1 shadow-none transition-colors outline-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  )
}
