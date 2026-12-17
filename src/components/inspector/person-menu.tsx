"use client"

import { useTranslations } from "next-intl"

import { Crosshair, Ellipsis, History, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { useFocusOn } from "@/components/focus/use-focus"
import { ConfirmableMenuItem } from "@/components/ui/confirmable"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useDirection } from "@/i18n/use-direction"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { GraphRuntimeNode } from "@/lib/graph/structure"

export function PersonMenu({ person }: { person: GraphRuntimeNode }) {
  const actionsT = useTranslations("Actions")
  const notificationsT = useTranslations("Notifications")
  const direction = useDirection()
  const openView = useWorkspaceStore((state) => state.openView)
  const focusOn = useFocusOn()
  const isMe = person.id === ME_NODE_ID

  const remove = () => {
    useGraphStore.getState().deleteNode(person.id)
    toast(notificationsT("personDeleted", { name: person.label }), {
      action: { label: actionsT("undo"), onClick: () => useGraphStore.getState().undo() },
    })
  }

  return (
    <DropdownMenu dir={direction}>
      <DropdownMenuTrigger
        aria-label={actionsT("more")}
        className="text-text-muted hover:text-text-main hover:bg-shade-2 data-[state=open]:bg-shade-2 data-[state=open]:text-text-main flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors"
      >
        <Ellipsis className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => openView("history")}>
          <History className="size-3.5" /> {actionsT("history")}
        </DropdownMenuItem>
        {!isMe && (
          <>
            <DropdownMenuItem onSelect={() => focusOn({ personId: person.id })}>
              <Crosshair className="size-3.5" /> {actionsT("focusOn", { person: person.label })}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <ConfirmableMenuItem
              confirmLabel={actionsT("confirmDelete")}
              icon={<Trash2 className="size-3.5" />}
              onConfirm={remove}
            >
              {actionsT("deletePerson")}
            </ConfirmableMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
