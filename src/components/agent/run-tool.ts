import { z } from "zod"

import { REMOVERS, WRITERS } from "@/components/agent/writers"
import { AgentError } from "@/lib/agent/lookup"
import { READERS } from "@/lib/agent/readers"
import { isToolKind, isToolName, parseToolInput } from "@/lib/agent/tools"
import { toIsoDate } from "@/lib/date"
import { useGraphStore } from "@/store/use-graph-store"

import type { Touched } from "@/lib/agent/lookup"
import type { RelayMessage, TabMessage } from "@/lib/agent/protocol"
import type { Phrasebook } from "@/lib/agent/readers"
import type { ToolName, ToolNameOf } from "@/lib/agent/tools"
import type { Snapshot } from "@/store/use-graph-store"

type ChangeName = ToolNameOf<"write" | "remove">

export type AgentUi = {
  phrases: Phrasebook
  approve: (name: ToolNameOf<"remove">, touched: Touched) => Promise<boolean>
  report: (name: ChangeName, touched: Touched, checkpoint: Snapshot | null) => void
}

const LOCKED = "CircleLens is locked. Ask the user to unlock it in their browser."
const DECLINED = "The user declined. Nothing was changed."

function readInput<N extends ToolName>(name: N, input: unknown) {
  const parsed = parseToolInput(name, input)
  if (!parsed.success) throw new AgentError(z.prettifyError(parsed.error))

  return parsed.data
}

function read<N extends ToolNameOf<"read">>(name: N, input: unknown, phrases: Phrasebook) {
  const map = useGraphStore.getState()
  return READERS[name](readInput(name, input), { map, today: toIsoDate(new Date()), phrases })
}

function write<N extends ToolNameOf<"write">>(name: N, input: unknown) {
  return WRITERS[name](readInput(name, input))
}

function prepareRemoval<N extends ToolNameOf<"remove">>(name: N, input: unknown) {
  return REMOVERS[name](readInput(name, input))
}

function commit(name: ChangeName, change: () => Touched, ui: AgentUi) {
  const { result, checkpoint } = useGraphStore.getState().transact(change)
  ui.report(name, result, checkpoint)

  return result
}

function requireOpen() {
  if (useGraphStore.getState().access !== "open") throw new AgentError(LOCKED)
}

async function perform(name: string, input: unknown, ui: AgentUi) {
  if (!isToolName(name)) throw new AgentError(`CircleLens has no tool called ${name}.`)
  requireOpen()

  if (isToolKind(name, "read")) return read(name, input, ui.phrases)
  if (isToolKind(name, "write")) return commit(name, () => write(name, input), ui)

  const { touched, remove } = prepareRemoval(name, input)
  if (!(await ui.approve(name, touched))) throw new AgentError(DECLINED)
  requireOpen()

  return commit(
    name,
    () => {
      remove()
      return touched
    },
    ui,
  )
}

export async function runTool({ id, name, input }: RelayMessage, ui: AgentUi): Promise<TabMessage> {
  try {
    return { type: "result", id, value: await perform(name, input, ui) }
  } catch (error) {
    const message = error instanceof AgentError ? error.message : `CircleLens failed: ${error}`
    return { type: "error", id, message }
  }
}
