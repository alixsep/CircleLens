"use client"

import { useLocale, useTranslations } from "next-intl"

import {
  BarChart3,
  Crosshair,
  Download,
  History,
  Languages,
  LayoutGrid,
  ListChecks,
  Menu,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Undo2,
  Upload,
} from "lucide-react"
import { toast } from "sonner"

import { useGraphFiles } from "@/components/graph/use-graph-files"
import { getHistoryShortcuts } from "@/components/graph/use-history-shortcuts"
import { CircleLensIcon } from "@/components/top-bar/circlelens-icon"
import { PersonSearch } from "@/components/top-bar/person-search"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { getLocaleDirection, LOCALE_NAMES, SUPPORTED_LOCALES } from "@/i18n/locales"
import { usePathname, useRouter } from "@/i18n/navigation"
import { getWeekProgress } from "@/lib/graph/plan"
import { DEFAULT_CAMERA } from "@/lib/graph/structure"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"
import { INSPECTOR_DOCKS, useWorkspaceStore } from "@/store/use-workspace-store"

import packageJson from "../../../package.json"

import type { AppLocale } from "@/i18n/locales"
import type { InspectorDock } from "@/store/use-workspace-store"
import type { LucideIcon } from "lucide-react"

const toolbarButtonClassName =
  "text-text-muted hover:text-text-main text-app-sm inline-flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 transition-colors focus-visible:outline-none"
const menuTriggerClassName = cn(toolbarButtonClassName, "data-[state=open]:text-text-main")
const GITHUB_URL = "https://github.com/alixsep/CircleLens"

const DOCK_ICONS = {
  bottom: PanelBottom,
  left: PanelLeft,
  right: PanelRight,
} as const satisfies Record<InspectorDock, LucideIcon>

function GitHubIcon() {
  return (
    <svg viewBox="0 0 192 192" aria-hidden="true" className="size-3.5 fill-none stroke-current">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="16"
        d="M120.755 170c.03-4.669.059-20.874.059-27.29 0-9.272-3.167-15.339-6.719-18.41 22.051-2.464 45.201-10.863 45.201-49.067 0-10.855-3.824-19.735-10.175-26.683 1.017-2.516 4.413-12.63-.987-26.32 0 0-8.296-2.672-27.202 10.204-7.912-2.213-16.371-3.308-24.784-3.352-8.414.044-16.872 1.14-24.785 3.352C52.457 19.558 44.162 22.23 44.162 22.23c-5.4 13.69-2.004 23.804-.987 26.32C36.824 55.498 33 64.378 33 75.233c0 38.204 23.149 46.603 45.2 49.067-3.551 3.071-6.719 9.138-6.719 18.41 0 6.416.03 22.621.059 27.29M27 130c9.939.703 15.67 9.735 15.67 9.735 8.834 15.199 23.178 10.803 28.815 8.265"
      />
    </svg>
  )
}

function MenuShortcut({ children }: { children: string }) {
  return (
    <kbd className="text-text-muted text-app-xs ms-auto ps-4 font-sans tracking-wide" dir="ltr">
      {children}
    </kbd>
  )
}

function ToolButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={toolbarButtonClassName}
          onClick={onClick}
        >
          <Icon className="size-3.5" />
          <span className="hidden md:inline">{label}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/** Compact application command bar layered above the graph canvas. */
export function TopBar() {
  const locale = useLocale() as AppLocale
  const actionsT = useTranslations("Actions")
  const actT = useTranslations("Act")
  const navigationT = useTranslations("Navigation")
  const notificationsT = useTranslations("Notifications")
  const graphT = useTranslations("Graph")
  const pathname = usePathname()
  const router = useRouter()
  const { fileInputRef, exportGraph, importGraph } = useGraphFiles()
  const openAnalysis = useWorkspaceStore((state) => state.openAnalysis)
  const openAct = useWorkspaceStore((state) => state.openAct)
  const openHistory = useWorkspaceStore((state) => state.openHistory)
  const openFocus = useWorkspaceStore((state) => state.openFocus)
  const inspectorDock = useWorkspaceStore((state) => state.inspectorDock)
  const setInspectorDock = useWorkspaceStore((state) => state.setInspectorDock)
  const week = useGraphStore((state) => state.plan.week)
  const canUndo = useGraphStore((state) => state.past.length > 0)
  const canRedo = useGraphStore((state) => state.future.length > 0)
  const progress = week?.moves.length ? actT("progress", getWeekProgress(week)) : null

  const addPerson = () => {
    useGraphStore.getState().addNode(graphT("newNode"))
    toast(notificationsT("personAdded"))
  }

  const saveGraph = () => {
    if (useGraphStore.getState().saveGraph()) toast(notificationsT("saved"))
  }

  const resetView = () => {
    useGraphStore.getState().glideCameraTo(DEFAULT_CAMERA)
    toast(notificationsT("viewReset"))
  }

  const setLocale = (nextLocale: string) => {
    if (nextLocale === locale) return
    router.replace(pathname, { locale: nextLocale as AppLocale })
  }

  return (
    <header className="group/bar bg-shade-1 fixed inset-x-0 top-0 z-80 h-9 shadow-[0_10px_36px_rgba(0,0,0,0.24)]">
      <div className="max-w-max-inspector-width relative mx-auto flex h-full w-full items-center justify-between px-1.5 sm:px-3">
        <div className="flex min-w-20 items-center gap-0.5 sm:gap-1">
          <DropdownMenu dir={getLocaleDirection(locale)}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={menuTriggerClassName}
                aria-label={navigationT("menu")}
              >
                <Menu className="size-3.5" />
                <span className="hidden sm:inline">{navigationT("menu")}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>{navigationT("workspace")}</DropdownMenuLabel>
              <DropdownMenuItem
                disabled={!canUndo}
                onSelect={(event) => {
                  event.preventDefault()
                  useGraphStore.getState().undo()
                }}
              >
                <Undo2 className="size-3.5" /> {actionsT("undo")}
                <MenuShortcut>{getHistoryShortcuts().undo}</MenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canRedo}
                onSelect={(event) => {
                  event.preventDefault()
                  useGraphStore.getState().redo()
                }}
              >
                <Redo2 className="size-3.5" /> {actionsT("redo")}
                <MenuShortcut>{getHistoryShortcuts().redo}</MenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={saveGraph}>
                <Save className="size-3.5" /> {actionsT("saveLayout")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={resetView}>
                <RotateCcw className="size-3.5" /> {actionsT("resetView")}
              </DropdownMenuItem>
              <DropdownMenuGroup className="inspector:block hidden">
                <DropdownMenuSeparator />
                <DropdownMenuLabel>{navigationT("dockLabel")}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={inspectorDock}
                  onValueChange={(dock) => setInspectorDock(dock as InspectorDock)}
                >
                  {INSPECTOR_DOCKS.map((dock) => {
                    const Icon = DOCK_ICONS[dock]

                    return (
                      <DropdownMenuRadioItem key={dock} value={dock} className="gap-2">
                        <Icon className="size-3.5" />
                        {navigationT(`docks.${dock}`)}
                      </DropdownMenuRadioItem>
                    )
                  })}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}>
                <Upload className="size-3.5" /> {actionsT("import")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={exportGraph}>
                <Download className="size-3.5" /> {actionsT("export")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>CircleLens v{packageJson.version}</DropdownMenuLabel>
            </DropdownMenuContent>
          </DropdownMenu>

          <ToolButton icon={Plus} label={actionsT("addPerson")} onClick={addPerson} />
          <DropdownMenu dir={getLocaleDirection(locale)}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={menuTriggerClassName}
                aria-label={navigationT("actions")}
              >
                <LayoutGrid className="size-3.5" />
                <span
                  className={cn("hidden items-baseline gap-1.5 md:flex", progress && "sm:flex")}
                >
                  <span className="hidden md:inline">{navigationT("actions")}</span>
                  {progress && (
                    <span className="text-app-xs tabular-nums opacity-70">{progress}</span>
                  )}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={openAnalysis}>
                <BarChart3 className="size-3.5" /> {actionsT("analyze")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={openAct}>
                <ListChecks className="size-3.5" /> {actionsT("act")}
                {progress && (
                  <span className="text-text-muted text-app-xs ms-auto tabular-nums">
                    {progress}
                  </span>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={openHistory}>
                <History className="size-3.5" /> {actionsT("history")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={openFocus}>
                <Crosshair className="size-3.5" /> {actionsT("focus")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div
          className="pointer-events-none absolute inset-s-1/2 flex -translate-x-1/2 items-center gap-1.5 transition-opacity max-sm:group-has-[input:focus]/bar:opacity-0"
          dir="ltr"
        >
          <CircleLensIcon showBackground={false} className="size-4" title="" aria-hidden="true" />
          <span className="text-text-main text-app-sm font-semibold tracking-[0.12em] uppercase">
            CircleLens
          </span>
        </div>

        <div className="flex min-w-20 items-center justify-end gap-1 sm:gap-1.5">
          <PersonSearch />
          <Tooltip>
            <TooltipTrigger asChild>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                dir="ltr"
                aria-label={navigationT("github")}
                className={cn(toolbarButtonClassName, "hidden shrink-0 sm:inline-flex")}
              >
                <GitHubIcon />
                <span>v{packageJson.version}</span>
              </a>
            </TooltipTrigger>
            <TooltipContent>{navigationT("github")}</TooltipContent>
          </Tooltip>
          <DropdownMenu dir={getLocaleDirection(locale)}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={menuTriggerClassName}
                aria-label={navigationT("language")}
              >
                <Languages className="size-3.5" />
                <span className="uppercase">{locale}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-[70dvh] overflow-y-auto">
              <DropdownMenuLabel>{navigationT("language")}</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={locale} onValueChange={setLocale}>
                {SUPPORTED_LOCALES.map((supportedLocale) => (
                  <DropdownMenuRadioItem key={supportedLocale} value={supportedLocale}>
                    <span className="me-3 w-4 uppercase opacity-45">{supportedLocale}</span>
                    <span>{LOCALE_NAMES[supportedLocale]}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".json,application/json"
          onChange={importGraph}
        />
      </div>
    </header>
  )
}
