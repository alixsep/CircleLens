import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"

const MESSAGES_DIR = path.join(process.cwd(), "src", "i18n", "messages")
const SOURCE_FILE = "en.json"

function flatten(value: unknown, prefix = ""): [string, unknown][] {
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => {
    const flatKey = prefix ? `${prefix}.${key}` : key
    const isGroup = typeof child === "object" && child !== null && !Array.isArray(child)

    return isGroup ? flatten(child, flatKey) : [[flatKey, child] as [string, unknown]]
  })
}

function readMessages(fileName: string) {
  return new Map(flatten(JSON.parse(readFileSync(path.join(MESSAGES_DIR, fileName), "utf8"))))
}

function audit(fileName: string, source: Map<string, unknown>) {
  let messages: Map<string, unknown>
  try {
    messages = readMessages(fileName)
  } catch (error) {
    return [`cannot be parsed: ${error}`]
  }

  const keys = [...messages.keys()]

  return [
    ...keys.filter((key) => /(^|\.)__/.test(key)).map((key) => `metadata-like key ${key}`),
    ...keys
      .filter((key) => typeof messages.get(key) !== "string" || !String(messages.get(key)).trim())
      .map((key) => `empty or non-text value ${key}`),
    ...[...source.keys()].filter((key) => !messages.has(key)).map((key) => `missing key ${key}`),
    ...keys.filter((key) => !source.has(key)).map((key) => `extra key ${key}`),
  ]
}

const source = readMessages(SOURCE_FILE)
const problems = readdirSync(MESSAGES_DIR)
  .filter((fileName) => fileName.endsWith(".json"))
  .sort()
  .flatMap((fileName) => audit(fileName, source).map((problem) => `${fileName}: ${problem}`))

if (problems.length > 0) {
  console.error(["i18n audit failed", ...problems].join("\n  "))
  process.exit(1)
}

console.log("i18n audit passed")
