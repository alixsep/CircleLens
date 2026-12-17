import { parseCsv } from "./csv"
import { parseVCards } from "./vcard"

import type { CountryCode } from "libphonenumber-js"

export { toVCards } from "./vcard"

export type ContactCard = { name: string; phones: string[]; emails: string[]; note?: string }
export type RawCard = { name: string; phones: string[]; emails: string[]; note: string }

export const CONTACT_LIMITS = { details: 8, phone: 40, email: 254, handle: 64 } as const

export type DetailKind = "phones" | "emails" | "handles"
type Details = Partial<Record<DetailKind, string[]>>
type Detail = { kind: DetailKind; value: string }

const DETAIL_LENGTHS: Record<DetailKind, number> = {
  phones: CONTACT_LIMITS.phone,
  emails: CONTACT_LIMITS.email,
  handles: CONTACT_LIMITS.handle,
}
const MIN_PHONE_DIGITS = 7
const HANDLE = /^@[\p{L}\p{N}._-]+$/u
const HANDLE_LINK = /^(?:https?:\/\/)?(?:www\.|m\.)?([a-z.]+)\/@?([\p{L}\p{N}._-]+)\/?(?:\?.*)?$/iu
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^\+?[\d\s().-]+$/

const HANDLE_SITES = {
  "instagram.com": "Instagram",
  "soundcloud.com": "SoundCloud",
  "t.me": "Telegram",
  "tiktok.com": "TikTok",
  "x.com": "X",
} as const
const SITE_ALIASES: Partial<Record<string, keyof typeof HANDLE_SITES>> = {
  "telegram.me": "t.me",
  "twitter.com": "x.com",
}

function readHandleLink(value: string) {
  const [, host = "", name = ""] = HANDLE_LINK.exec(value) ?? []
  const site = SITE_ALIASES[host.toLowerCase()] ?? host.toLowerCase()

  return site in HANDLE_SITES ? { site: site as keyof typeof HANDLE_SITES, name } : null
}

export function describeHandle(value: string) {
  const link = readHandleLink(value)
  if (!link) return { name: value, platform: null, href: null }

  const path = link.site === "tiktok.com" ? `@${link.name}` : link.name
  return {
    name: `@${link.name}`,
    platform: HANDLE_SITES[link.site],
    href: `https://${link.site}/${path}`,
  }
}

function detailKey(value: string) {
  const link = readHandleLink(value)
  if (link) return `handle:${link.site}/${link.name.toLowerCase()}`
  if (HANDLE.test(value)) return `handle:${value.slice(1).toLowerCase()}`
  if (value.includes("@")) return `email:${value.toLowerCase()}`

  const digits = value.replace(/\D/g, "")
  return digits.length >= MIN_PHONE_DIGITS ? `tel:${digits}` : null
}

export function contactKeys({ phones = [], emails = [], handles = [] }: Details) {
  return [...phones, ...emails, ...handles].flatMap((value) => detailKey(value) ?? [])
}

function classifyDetail(value: string): Detail | null {
  if (EMAIL.test(value)) return { kind: "emails", value }
  if (PHONE.test(value)) return detailKey(value) ? { kind: "phones", value } : null

  const link = readHandleLink(value)
  if (link) return { kind: "handles", value: `${link.site}/${link.name}` }

  const handle = `@${value.replace(/^@/, "")}`
  return HANDLE.test(handle) ? { kind: "handles", value: handle } : null
}

export function readDetail(input: string) {
  const detail = classifyDetail(input.trim())
  return detail && detail.value.length <= DETAIL_LENGTHS[detail.kind] ? detail : null
}

export function mergeDetails(current: string[] = [], added: string[]) {
  const merged = new Map(current.map((value) => [detailKey(value), value]))

  for (const value of added) {
    const key = detailKey(value)
    if (!merged.has(key)) merged.set(key, value)
  }

  return [...merged.values()].slice(0, CONTACT_LIMITS.details)
}

function tidy(
  { name, phones, emails, note }: RawCard,
  formatPhone: (phone: string) => string,
): ContactCard | null {
  const clean = (value: string) => value.replace(/\s+/g, " ").trim()
  const label = clean(name)
  if (!label) return null

  const keep = (values: string[], maxLength: number, kind: "tel:" | "email:") =>
    mergeDetails(
      [],
      values.filter((value) => value.length <= maxLength && detailKey(value)?.startsWith(kind)),
    )
  const text = note.trim()

  return {
    name: label,
    phones: keep(phones.map(clean).map(formatPhone), CONTACT_LIMITS.phone, "tel:"),
    emails: keep(emails.map(clean), CONTACT_LIMITS.email, "email:"),
    ...(text && { note: text }),
  }
}

function mergeDuplicates(cards: ContactCard[]) {
  const merged: ContactCard[] = []
  const byKey = new Map<string, ContactCard>()

  for (const card of cards) {
    const keys = contactKeys(card)
    const identity = keys.length ? keys : [`name:${card.name.toLowerCase()}`]
    const existing = identity.map((key) => byKey.get(key)).find(Boolean)

    if (existing) {
      existing.phones = mergeDetails(existing.phones, card.phones)
      existing.emails = mergeDetails(existing.emails, card.emails)
      if (card.note) existing.note ??= card.note
    } else {
      merged.push(card)
    }

    identity.forEach((key) => byKey.set(key, existing ?? card))
  }

  return merged
}

const BYTE_ORDER_MARKS = [
  { encoding: "utf-8", bytes: [0xef, 0xbb, 0xbf] },
  { encoding: "utf-16le", bytes: [0xff, 0xfe] },
  { encoding: "utf-16be", bytes: [0xfe, 0xff] },
]

export function decodeContactFile(bytes: Uint8Array, legacyEncoding: string) {
  const marked = BYTE_ORDER_MARKS.find((mark) => mark.bytes.every((byte, i) => bytes[i] === byte))
  if (marked) return new TextDecoder(marked.encoding).decode(bytes)

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder(legacyEncoding).decode(bytes)
  }
}

export async function parseContacts(text: string, region?: CountryCode) {
  const entries = /^\s*BEGIN:VCARD/i.test(text) ? await parseVCards(text) : await parseCsv(text)
  const { parsePhoneNumberFromString } = await import("libphonenumber-js/min")
  const formatPhone = (phone: string) => {
    const parsed = parsePhoneNumberFromString(phone, region)
    return parsed?.isValid() ? parsed.formatInternational() : phone
  }
  const cards = entries.flatMap((entry) => (entry && tidy(entry, formatPhone)) ?? [])

  return { cards: mergeDuplicates(cards), skipped: entries.length - cards.length }
}
