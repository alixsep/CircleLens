import { Server } from "@modelcontextprotocol/server"
import { serveStdio } from "@modelcontextprotocol/server/stdio"
import open from "open"

import { AGENT_INSTRUCTIONS, describeTools } from "@/lib/agent/tools"

import packageJson from "../package.json"

import { createRelay } from "./relay"

const APP_URL = new URL(process.env.CIRCLELENS_URL ?? "https://alixsep.github.io/CircleLens/")
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

let tools = describeTools()

const server = new Server(
  { name: "circlelens", title: "CircleLens", version: packageJson.version },
  { capabilities: { tools: { listChanged: true } }, instructions: AGENT_INSTRUCTIONS },
)

const relay = createRelay({
  isAllowedOrigin: (origin) => origin === APP_URL.origin || LOCAL_ORIGIN.test(origin),
  onTools: (next) => {
    if (JSON.stringify(next) === JSON.stringify(tools)) return

    tools = next
    server.sendToolListChanged().catch(() => undefined)
  },
  onMissingTab: () => void open(new URL("#agent", APP_URL).href).catch(() => undefined),
})

server.setRequestHandler("tools/list", () => ({ tools }))
server.setRequestHandler("tools/call", async ({ params }) => {
  try {
    const value = await relay.call(params.name, params.arguments ?? {})
    return { content: [{ type: "text", text: JSON.stringify(value) }] }
  } catch (error) {
    return { isError: true, content: [{ type: "text", text: (error as Error).message }] }
  }
})

relay.listening.catch((error: Error) => console.error(error.message))
serveStdio(() => server)
process.stdin.once("close", () => relay.close().then(() => process.exit(0)))
