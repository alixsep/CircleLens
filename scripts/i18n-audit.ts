import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"

const SOURCE_LOCALE = "en"
const MESSAGES_DIR = path.join(process.cwd(), "src", "i18n", "messages")

type JsonObject = Record<string, unknown>

type LocaleErrors = {
  parseErrors: string[]
  metadataKeys: string[]
  emptyValues: string[]
  nonStringValues: string[]
  missingKeys: string[]
  extraKeys: string[]
}

/** Creates an empty accumulator for all checks performed against one locale. */
function createLocaleErrors(): LocaleErrors {
  return {
    parseErrors: [],
    metadataKeys: [],
    emptyValues: [],
    nonStringValues: [],
    missingKeys: [],
    extraKeys: [],
  }
}

/** Narrows JSON-like values to plain objects that can contain nested messages. */
function isRecord(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** Reads and parses a JSON file as unknown so validation remains explicit. */
function readJson(filePath: string) {
  return JSON.parse(readFileSync(filePath, "utf8")) as unknown
}

/**
 * Flattens nested next-intl messages into dot-delimited keys.
 *
 * @remarks
 * Non-string leaves are reported instead of coerced because next-intl message
 * values in this app are expected to be plain strings.
 */
function flattenMessages(value: unknown, errors: LocaleErrors, prefix: string[] = []) {
  const messages = new Map<string, string>()

  if (!isRecord(value)) {
    errors.nonStringValues.push(prefix.join(".") || "<root>")
    return messages
  }

  for (const [key, child] of Object.entries(value)) {
    const keyPath = [...prefix, key]
    const flatKey = keyPath.join(".")

    if (key.startsWith("__")) {
      errors.metadataKeys.push(flatKey)
    }

    if (isRecord(child)) {
      for (const [childKey, childValue] of flattenMessages(child, errors, keyPath)) {
        messages.set(childKey, childValue)
      }
      continue
    }

    if (typeof child !== "string") {
      errors.nonStringValues.push(flatKey)
      continue
    }

    if (child.trim().length === 0) {
      errors.emptyValues.push(flatKey)
    }

    messages.set(flatKey, child)
  }

  return messages
}

/** Prints one error section when it contains at least one key. */
function printKeyList(title: string, keys: string[]) {
  if (keys.length === 0) return

  console.error(`  ${title}:`)
  for (const key of keys.sort()) {
    console.error(`    - ${key}`)
  }
}

/** Prints all collected errors for a locale in a CI-friendly format. */
function printLocaleErrors(locale: string, errors: LocaleErrors) {
  const hasErrors = Object.values(errors).some((items) => items.length > 0)
  if (!hasErrors) return

  console.error(`\n[${locale}]`)
  printKeyList("Parse errors", errors.parseErrors)
  printKeyList("Metadata-like keys starting with __", errors.metadataKeys)
  printKeyList("Empty string values", errors.emptyValues)
  printKeyList("Non-string values", errors.nonStringValues)
  printKeyList("Missing keys", errors.missingKeys)
  printKeyList("Extra keys", errors.extraKeys)
}

if (!existsSync(MESSAGES_DIR)) {
  console.error(`Missing messages directory: ${MESSAGES_DIR}`)
  process.exit(1)
}

const sourceFile = path.join(MESSAGES_DIR, `${SOURCE_LOCALE}.json`)
const localeFiles = readdirSync(MESSAGES_DIR)
  .filter((fileName) => fileName.endsWith(".json"))
  .sort()

const errorsByLocale = new Map<string, LocaleErrors>()
const sourceErrors = createLocaleErrors()
errorsByLocale.set(SOURCE_LOCALE, sourceErrors)

let sourceMessages = new Map<string, string>()

try {
  sourceMessages = flattenMessages(readJson(sourceFile), sourceErrors)
} catch (error) {
  sourceErrors.parseErrors.push(error instanceof Error ? error.message : String(error))
}

const sourceKeys = new Set(sourceMessages.keys())
const targetLocaleFiles = localeFiles.filter((fileName) => fileName !== `${SOURCE_LOCALE}.json`)

if (targetLocaleFiles.length === 0) {
  sourceErrors.parseErrors.push("No target locale files found")
}

for (const fileName of targetLocaleFiles) {
  const locale = path.basename(fileName, ".json")
  const localeErrors = createLocaleErrors()
  errorsByLocale.set(locale, localeErrors)

  let localeMessages = new Map<string, string>()

  try {
    localeMessages = flattenMessages(readJson(path.join(MESSAGES_DIR, fileName)), localeErrors)
  } catch (error) {
    localeErrors.parseErrors.push(error instanceof Error ? error.message : String(error))
  }

  const localeKeys = new Set(localeMessages.keys())

  for (const key of sourceKeys) {
    if (!localeKeys.has(key)) {
      localeErrors.missingKeys.push(key)
    }
  }

  for (const key of localeKeys) {
    if (!sourceKeys.has(key)) {
      localeErrors.extraKeys.push(key)
    }
  }
}

const hasErrors = [...errorsByLocale.values()].some((errors) =>
  Object.values(errors).some((items) => items.length > 0),
)

if (hasErrors) {
  console.error("i18n audit failed")

  for (const [locale, errors] of errorsByLocale) {
    printLocaleErrors(locale, errors)
  }

  process.exit(1)
}

console.log("i18n audit passed")
