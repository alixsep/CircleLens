import { WebSocketServer } from "ws"

import { AGENT_LINK, LINK_CLOSE, readMessage, TabMessageSchema } from "@/lib/agent/protocol"

import type { RelayMessage, ToolSpec } from "@/lib/agent/protocol"
import type { WebSocket } from "ws"

const WAIT_MS = { linked: 6_000, opened: 45_000, answer: 120_000 }

const NOT_OPEN =
  "CircleLens isn't open. Ask the user to open it in their browser and turn on Menu → Connect an AI agent → Allow AI agents to connect."
const PORT_TAKEN =
  "Another AI app is already connected to CircleLens. Close it or remove CircleLens from it, then try again."

type RelayOptions = {
  port?: number
  waitMs?: Partial<typeof WAIT_MS>
  isAllowedOrigin: (origin: string) => boolean
  onTools: (tools: ToolSpec[]) => void
  onMissingTab: () => void
}

type Pending = { socket: WebSocket; settle: (outcome: { value: unknown } | Error) => void }

export function createRelay({ port = AGENT_LINK.port, waitMs, ...events }: RelayOptions) {
  const wait = { ...WAIT_MS, ...waitMs }
  const pending = new Map<number, Pending>()
  const waiters = new Set<(socket: WebSocket) => void>()
  let tab: WebSocket | null = null
  let failure: Error | null = null
  let nextId = 0

  const server = new WebSocketServer({
    host: AGENT_LINK.host,
    port,
    verifyClient: ({ origin }: { origin: string }) => events.isAllowedOrigin(origin),
  })
  const listening = new Promise<number>((resolve, reject) => {
    server.once("listening", () => resolve((server.address() as { port: number }).port))
    server.on("error", (error: NodeJS.ErrnoException) => {
      failure = error.code === "EADDRINUSE" ? new Error(PORT_TAKEN) : error
      reject(failure)
    })
  })

  const adopt = (socket: WebSocket, tools: ToolSpec[]) => {
    if (tab !== socket) tab?.close(LINK_CLOSE.replaced)
    tab = socket
    events.onTools(tools)
    waiters.forEach((resume) => resume(socket))
  }

  server.on("connection", (socket) => {
    socket.on("message", (data) => {
      const message = readMessage(TabMessageSchema, data.toString())
      if (!message) return
      if (message.type === "hello") {
        if (message.protocol === AGENT_LINK.protocol) adopt(socket, message.tools)
        else socket.close(LINK_CLOSE.outdated)
        return
      }

      pending
        .get(message.id)
        ?.settle(message.type === "result" ? { value: message.value } : new Error(message.message))
    })
    socket.on("close", () => {
      if (tab === socket) tab = null
      pending.forEach((call) => {
        if (call.socket === socket) call.settle(new Error("CircleLens closed before it answered."))
      })
    })
  })

  const waitForTab = (ms: number) =>
    new Promise<WebSocket | null>((resolve) => {
      const resume = (socket: WebSocket | null) => {
        clearTimeout(timer)
        waiters.delete(resume)
        resolve(socket)
      }
      const timer = setTimeout(resume, ms, null)
      waiters.add(resume)
    })

  const reachTab = async () => {
    if (failure) throw failure
    if (tab) return tab

    const linked = await waitForTab(wait.linked)
    if (linked) return linked

    events.onMissingTab()
    const opened = await waitForTab(wait.opened)
    if (!opened) throw new Error(NOT_OPEN)
    return opened
  }

  const call = async (name: string, input: unknown) => {
    const socket = await reachTab()
    const id = nextId++

    return new Promise<unknown>((resolve, reject) => {
      const settle = (outcome: { value: unknown } | Error) => {
        clearTimeout(timer)
        pending.delete(id)
        if (outcome instanceof Error) reject(outcome)
        else resolve(outcome.value)
      }
      const timer = setTimeout(
        settle,
        wait.answer,
        new Error("CircleLens took too long to answer."),
      )
      pending.set(id, { socket, settle })

      const message: RelayMessage = { type: "call", id, name, input }
      socket.send(JSON.stringify(message))
    })
  }

  const close = () =>
    new Promise<void>((resolve) => {
      server.clients.forEach((client) => client.terminate())
      server.close(() => resolve())
    })

  return { listening, call, close }
}
