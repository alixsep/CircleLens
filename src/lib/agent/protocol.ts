import { z } from "zod"

export const AGENT_LINK = { host: "127.0.0.1", port: 41_729, protocol: 1 } as const
export const LINK_CLOSE = { replaced: 4001, outdated: 4002 } as const

const ToolSpecSchema = z.object({
  name: z.string(),
  description: z.string(),
  inputSchema: z.object({ type: z.literal("object") }).catchall(z.unknown()),
  annotations: z.record(z.string(), z.boolean()),
})

export const TabMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hello"), protocol: z.number(), tools: z.array(ToolSpecSchema) }),
  z.object({ type: z.literal("result"), id: z.number(), value: z.unknown() }),
  z.object({ type: z.literal("error"), id: z.number(), message: z.string() }),
])

export const RelayMessageSchema = z.object({
  type: z.literal("call"),
  id: z.number(),
  name: z.string(),
  input: z.unknown(),
})

export type ToolSpec = z.infer<typeof ToolSpecSchema>
export type TabMessage = z.infer<typeof TabMessageSchema>
export type RelayMessage = z.infer<typeof RelayMessageSchema>

export function readMessage<T>(schema: z.ZodType<T>, text: string) {
  try {
    return schema.parse(JSON.parse(text))
  } catch {
    return null
  }
}
