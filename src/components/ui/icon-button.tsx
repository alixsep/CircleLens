import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import type { LucideIcon } from "lucide-react"
import type { ComponentPropsWithoutRef } from "react"

type IconButtonProps = ComponentPropsWithoutRef<"button"> & {
  icon: LucideIcon
  label: string
  iconClassName?: string
}

export function IconButton({
  icon: Icon,
  label,
  className,
  iconClassName,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "text-text-muted hover:text-text-main hover:bg-shade-3 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors",
            className,
          )}
          {...props}
        >
          <Icon className={cn("size-4", iconClassName)} aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
