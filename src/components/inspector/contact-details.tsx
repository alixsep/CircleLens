"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { ArrowUpRight, AtSign, Contact, Copy, Mail, Phone, X } from "lucide-react"
import { toast } from "sonner"

import { IconButton } from "@/components/ui/icon-button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { TextInput } from "@/components/ui/text-input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { describeHandle, mergeDetails, readDetail } from "@/lib/contacts"
import { orNothing } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"

import type { DetailKind } from "@/lib/contacts"
import type { GraphRuntimeNode } from "@/lib/graph/structure"
import type { LucideIcon } from "lucide-react"
import type { FormEvent } from "react"

type DetailView = { name: string; platform: string | null; href: string | null }

const KINDS = {
  phones: {
    icon: Phone,
    describe: (value) => ({ name: value, platform: null, href: `tel:${value}` }),
  },
  emails: {
    icon: Mail,
    describe: (value) => ({ name: value, platform: null, href: `mailto:${value}` }),
  },
  handles: { icon: AtSign, describe: describeHandle },
} as const satisfies Record<
  DetailKind,
  { icon: LucideIcon; describe: (value: string) => DetailView }
>

const rowClassName =
  "hover:bg-shade-2 text-app-sm flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-2.5 transition-colors"

export function ContactDetails({ node }: { node: GraphRuntimeNode }) {
  const t = useTranslations("Graph")
  const updateNode = useGraphStore((state) => state.updateNode)
  const [draft, setDraft] = useState("")
  const [invalid, setInvalid] = useState(false)
  const details = (Object.keys(KINDS) as DetailKind[]).flatMap((kind) =>
    (node[kind] ?? []).map((value) => ({ kind, value })),
  )

  const add = (event: FormEvent) => {
    event.preventDefault()
    const detail = readDetail(draft)
    if (!detail) return setInvalid(true)

    updateNode(node.id, { [detail.kind]: mergeDetails(node[detail.kind], [detail.value]) })
    setDraft("")
  }

  const remove = (kind: DetailKind, value: string) =>
    updateNode(node.id, { [kind]: orNothing((node[kind] ?? []).filter((item) => item !== value)) })

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value)
    toast(t("copied", { value }))
  }

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger
            aria-label={t("contactDetails")}
            className="bg-shade-2 hover:bg-shade-3 data-[state=open]:bg-shade-3 text-text-muted hover:text-text-main data-[state=open]:text-text-main flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors"
          >
            <Contact className="size-4" aria-hidden="true" />
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("contactDetails")}</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-72">
        {details.length > 0 && (
          <ul className="mb-1.5 flex flex-col">
            {details.map(({ kind, value }) => {
              const { icon: Icon, describe } = KINDS[kind]
              const { name, platform, href } = describe(value)
              const content = (
                <>
                  <Icon className="text-text-muted size-3.5 shrink-0" aria-hidden="true" />
                  <bdi dir="ltr" className="truncate">
                    {name}
                  </bdi>
                  {platform && <span className="text-text-muted text-app-xs">{platform}</span>}
                </>
              )

              return (
                <li key={`${kind}:${value}`} className="flex items-center gap-0.5">
                  {platform ? (
                    <a href={href} target="_blank" rel="noreferrer" className={rowClassName}>
                      {content}
                      <ArrowUpRight
                        className="text-text-muted ms-auto size-3 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  ) : href ? (
                    <a href={href} className={rowClassName}>
                      {content}
                    </a>
                  ) : (
                    <button type="button" className={rowClassName} onClick={() => copy(value)}>
                      {content}
                      <Copy
                        className="text-text-muted ms-auto size-3 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  )}
                  <IconButton
                    icon={X}
                    label={t("removeDetail", { value: name })}
                    iconClassName="size-3.5"
                    onClick={() => remove(kind, value)}
                  />
                </li>
              )
            })}
          </ul>
        )}
        <form onSubmit={add}>
          <TextInput
            className="w-full"
            dir="auto"
            value={draft}
            placeholder={t("addDetail")}
            aria-label={t("addDetail")}
            aria-invalid={invalid}
            onChange={(event) => {
              setDraft(event.target.value)
              setInvalid(false)
            }}
          />
          {invalid && <p className="text-error text-app-xs mt-1.5 px-0.5">{t("invalidDetail")}</p>}
        </form>
      </PopoverContent>
    </Popover>
  )
}
