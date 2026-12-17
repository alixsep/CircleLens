"use client"

import { useEffect, useEffectEvent } from "react"

import { runTool } from "@/components/agent/run-tool"
import { useAgentUi } from "@/components/agent/use-agent-ui"
import { AGENT_LINK, LINK_CLOSE, readMessage, RelayMessageSchema } from "@/lib/agent/protocol"
import { describeTools } from "@/lib/agent/tools"
import { useAgentStore } from "@/store/use-agent-store"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { RelayMessage, TabMessage } from "@/lib/agent/protocol"

type Answer = (call: RelayMessage) => Promise<TabMessage>
type LinkEnd = "failed" | "closed" | "replaced" | "outdated"

const LOCK_NAME = "circlelens-agent-link"
const OPEN_SETUP_HASH = "#agent"
const RETRY_MS = { first: 1000, max: 5000 }
const LOCAL_NETWORK_PERMISSIONS = ["loopback-network", "local-network-access"]
const FINAL_ENDS: Partial<Record<number, LinkEnd>> = {
  [LINK_CLOSE.replaced]: "replaced",
  [LINK_CLOSE.outdated]: "outdated",
}

function link(signal: AbortSignal, answer: Answer) {
  return new Promise<LinkEnd>((resolve) => {
    const socket = new WebSocket(`ws://${AGENT_LINK.host}:${AGENT_LINK.port}`)
    const close = () => socket.close()
    let opened = false
    signal.addEventListener("abort", close, { once: true })

    socket.onopen = () => {
      opened = true
      const hello: TabMessage = {
        type: "hello",
        protocol: AGENT_LINK.protocol,
        tools: describeTools(),
      }
      socket.send(JSON.stringify(hello))
      useAgentStore.getState().setStatus("connected")
    }
    socket.onmessage = async ({ data }) => {
      const call = readMessage(RelayMessageSchema, String(data))
      if (call) socket.send(JSON.stringify(await answer(call)))
    }
    socket.onclose = ({ code }) => {
      signal.removeEventListener("abort", close)
      resolve(FINAL_ENDS[code] ?? (opened ? "closed" : "failed"))
    }
  })
}

async function isBlocked() {
  const states = await Promise.allSettled(
    LOCAL_NETWORK_PERMISSIONS.map((name) =>
      navigator.permissions.query({ name: name as PermissionName }),
    ),
  )
  return states.some((state) => state.status === "fulfilled" && state.value.state === "denied")
}

function untilAborted(signal: AbortSignal) {
  return new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve()))
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer)
        resolve()
      },
      { once: true },
    )
  })
}

async function stayLinked(signal: AbortSignal, answer: Answer) {
  const { setStatus } = useAgentStore.getState()
  let failures = 0
  setStatus("waiting")

  while (!signal.aborted) {
    const end = await link(signal, answer)
    if (signal.aborted) return
    if (end === "replaced" || end === "outdated") {
      setStatus(end)
      return untilAborted(signal)
    }

    failures = end === "failed" ? failures + 1 : 0
    setStatus(failures > 0 && (await isBlocked()) ? "blocked" : "waiting")
    await sleep(Math.min(RETRY_MS.first * 2 ** (failures - 1), RETRY_MS.max), signal)
  }
}

export function useAgentLink() {
  const allowed = useAgentStore((state) => state.allowed)
  const mapOpen = useGraphStore((state) => state.access === "open")
  const ui = useAgentUi()
  const answer = useEffectEvent((call: RelayMessage) => runTool(call, ui))

  useEffect(() => useAgentStore.getState().restoreAllowed(), [])

  useEffect(() => {
    if (!mapOpen || location.hash !== OPEN_SETUP_HASH) return

    history.replaceState(null, "", location.pathname + location.search)
    if (!useAgentStore.getState().allowed) useWorkspaceStore.getState().setAgentOpen(true)
  }, [mapOpen])

  useEffect(() => {
    if (!allowed) return

    const controller = new AbortController()
    navigator.locks
      .request(LOCK_NAME, { signal: controller.signal }, () =>
        stayLinked(controller.signal, (call) => answer(call)),
      )
      .catch(() => undefined)

    return () => controller.abort()
  }, [allowed])
}
