// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest"
import WebSocket from "ws"

import { LINK_CLOSE } from "@/lib/agent/protocol"

import { createRelay } from "./relay"

import type { RelayMessage, TabMessage } from "@/lib/agent/protocol"

const APP_ORIGIN = "https://circlelens.test"
const HELLO: TabMessage = { type: "hello", protocol: 1, tools: [] }
const relays: ReturnType<typeof createRelay>[] = []

async function startRelay(onMissingTab = vi.fn()) {
  const relay = createRelay({
    port: 0,
    waitMs: { linked: 20, opened: 50 },
    isAllowedOrigin: (origin) => origin === APP_ORIGIN,
    onTools: vi.fn(),
    onMissingTab,
  })
  relays.push(relay)
  return { relay, port: await relay.listening }
}

function openTab(port: number, origin = APP_ORIGIN) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}`, { origin })
  return new Promise<WebSocket>((resolve, reject) => {
    socket.once("open", () => resolve(socket))
    socket.once("error", reject)
  })
}

function answerCalls(tab: WebSocket, answer: (call: RelayMessage) => TabMessage) {
  tab.on("message", (data) => tab.send(JSON.stringify(answer(JSON.parse(String(data))))))
}

describe("relay", () => {
  afterEach(async () => {
    await Promise.all(relays.splice(0).map((relay) => relay.close()))
  })

  it("refuses pages from other sites", async () => {
    const { port } = await startRelay()

    await expect(openTab(port, "https://elsewhere.test")).rejects.toThrow("401")
  })

  it("forwards calls to the open tab and returns its answers", async () => {
    const { relay, port } = await startRelay()
    const tab = await openTab(port)
    tab.send(JSON.stringify(HELLO))
    answerCalls(tab, ({ id, name, input }) =>
      name === "find_people"
        ? { type: "result", id, value: { input } }
        : { type: "error", id, message: "Nobody has the id n9." },
    )

    await expect(relay.call("find_people", { query: "Sara" })).resolves.toEqual({
      input: { query: "Sara" },
    })
    await expect(relay.call("get_person", { personId: "n9" })).rejects.toThrow("n9")
  })

  it("opens CircleLens when no tab is connected, then explains how to connect", async () => {
    const onMissingTab = vi.fn()
    const { relay } = await startRelay(onMissingTab)

    await expect(relay.call("get_overview", {})).rejects.toThrow("isn't open")
    expect(onMissingTab).toHaveBeenCalledOnce()
  })

  it("asks a tab from another version to update", async () => {
    const { port } = await startRelay()
    const tab = await openTab(port)
    const closed = new Promise((resolve) => tab.once("close", resolve))

    tab.send(JSON.stringify({ ...HELLO, protocol: 99 }))

    await expect(closed).resolves.toBe(LINK_CLOSE.outdated)
  })
})
