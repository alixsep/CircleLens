import type { RawCard } from "./index"
import type ICAL from "ical.js"

type Person = { label: string; phones?: string[]; emails?: string[] }
type Card = InstanceType<typeof ICAL.Component>

const CARD = /BEGIN:VCARD[\s\S]*?END:VCARD/gi
const QUOTED_PRINTABLE = /^(ENCODING=)?QUOTED-PRINTABLE$/i
const LEGACY_PARAMETER = /^(ENCODING=|CHARSET=|QUOTED-PRINTABLE$)/i

function decodeQuotedPrintable(value: string, charset: string) {
  const encoder = new TextEncoder()
  const bytes = (value.match(/=[0-9a-f]{2}|[^=]+|=/gi) ?? []).flatMap((token) =>
    /^=[0-9a-f]{2}$/i.test(token) ? [parseInt(token.slice(1), 16)] : [...encoder.encode(token)],
  )

  try {
    return new TextDecoder(charset).decode(new Uint8Array(bytes))
  } catch {
    return new TextDecoder().decode(new Uint8Array(bytes))
  }
}

function upgradeLegacyLine(line: string) {
  const colon = line.indexOf(":")
  if (colon < 0) return line

  const [name, ...parameters] = line.slice(0, colon).split(";")
  const value = line.slice(colon + 1)
  const charset = parameters.find((parameter) => /^CHARSET=/i.test(parameter))?.slice(8)
  const kept = parameters
    .filter((parameter) => !LEGACY_PARAMETER.test(parameter))
    .map((parameter) => (parameter.includes("=") ? parameter : `TYPE=${parameter}`))
  const decoded = parameters.some((parameter) => QUOTED_PRINTABLE.test(parameter))
    ? decodeQuotedPrintable(value, charset ?? "utf-8")
        .replace(/[\\,]/g, "\\$&")
        .replace(/\r?\n/g, "\\n")
    : value

  return `${[name, ...kept].join(";")}:${decoded}`
}

function upgradeLegacyCard(card: string) {
  if (!/^VERSION:2\.1\s*$/im.test(card)) return card

  const lines: string[] = []
  for (const line of card.split(/\r\n|\r|\n/)) {
    const previous = lines.at(-1)
    if (previous?.endsWith("=") && /QUOTED-PRINTABLE/i.test(previous)) {
      lines[lines.length - 1] = previous.slice(0, -1) + line
    } else {
      lines.push(line)
    }
  }

  return lines
    .map(upgradeLegacyLine)
    .join("\r\n")
    .replace(/^VERSION:2\.1/im, "VERSION:3.0")
}

function readCard(card: Card): RawCard {
  const texts = (name: string) =>
    card.getAllProperties(name).flatMap((property) => property.getValues().flat(2).map(String))
  const [family = "", given = "", additional = ""] = (card.getFirstPropertyValue("n") ?? []) as (
    string | string[]
  )[]
  const composed = [given, additional, family]
    .flat()
    .filter((part) => part.trim())
    .join(" ")

  return {
    name: texts("fn")[0]?.trim() || composed || texts("org")[0] || "",
    phones: texts("tel").map((phone) => phone.replace(/^tel:/i, "")),
    emails: texts("email").map((email) => email.replace(/^mailto:/i, "")),
    note: texts("note").join("\n"),
  }
}

export async function parseVCards(text: string): Promise<(RawCard | null)[]> {
  const { default: ICAL } = await import("ical.js")

  return (text.match(CARD) ?? []).map((block) => {
    try {
      return readCard(new ICAL.Component(ICAL.parse(upgradeLegacyCard(block))))
    } catch {
      return null
    }
  })
}

export async function toVCards(people: Person[]) {
  const { default: ICAL } = await import("ical.js")

  return people
    .map(({ label, phones = [], emails = [] }) => {
      const card = new ICAL.Component("vcard")
      card.addPropertyWithValue("version", "3.0")
      card.addPropertyWithValue("fn", label)
      card.addPropertyWithValue("n", ["", label, "", "", ""])
      phones.forEach((phone) => card.addPropertyWithValue("tel", phone))
      emails.forEach((email) => card.addPropertyWithValue("email", email))

      return `${card.toString()}\r\n`
    })
    .join("")
}
