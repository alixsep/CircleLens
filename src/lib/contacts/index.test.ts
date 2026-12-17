import { describe, expect, it } from "vitest"

import {
  decodeContactFile,
  describeHandle,
  mergeDetails,
  parseContacts,
  readDetail,
  toVCards,
} from "@/lib/contacts"

const lines = (...rows: string[]) => rows.join("\r\n")
const cardsIn = async (text: string) => (await parseContacts(text)).cards

describe("parseContacts", () => {
  it("reads vCards from phones, including Android's quoted-printable names", async () => {
    const file = lines(
      "BEGIN:VCARD",
      "VERSION:2.1",
      "N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=D8=B1=D8=B6=D8=A7=DB=8C=DB=8C;=D8=B9=D9=84=DB=8C;;;",
      "FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=D8=B9=D9=84=DB=8C=20=D8=B1=D8=B6=D8=A7=DB=8C=",
      "=DB=8C",
      "TEL;CELL;PREF:+98 912 345 6789",
      "END:VCARD",
      "BEGIN:VCARD",
      "VERSION:3.0",
      "PRODID:-//Apple Inc.//iPhone OS 17.0//EN",
      "N:Laurent;Zoé;;;",
      "item1.EMAIL;type=INTERNET;type=pref:zoe@example.com",
      "NOTE:Met at the design meetup\\, Lyon.\\nLikes clim",
      " bing.",
      "END:VCARD",
      "BEGIN:VCARD",
      "VERSION:4.0",
      "ORG:Acme Corp;Sales",
      "TEL;VALUE=uri;TYPE=cell:tel:+1-555-010-2030",
      "END:VCARD",
    )

    expect(await cardsIn(file)).toEqual([
      { name: "علی رضایی", phones: ["+98 912 345 6789"], emails: [] },
      {
        name: "Zoé Laurent",
        phones: [],
        emails: ["zoe@example.com"],
        note: "Met at the design meetup, Lyon.\nLikes climbing.",
      },
      { name: "Acme Corp", phones: ["+1-555-010-2030"], emails: [] },
    ])
  })

  it("skips unreadable or nameless entries without losing the rest of the file", async () => {
    const file = lines(
      "BEGIN:VCARD",
      "VERSION:3.0",
      "FN:Broken",
      "this line is not a property",
      "END:VCARD",
      "BEGIN:VCARD",
      "VERSION:3.0",
      "TEL:+1 555 010 0100",
      "END:VCARD",
      "BEGIN:VCARD",
      "VERSION:3.0",
      "FN:Kept",
      "END:VCARD",
    )

    expect(await parseContacts(file)).toEqual({
      cards: [{ name: "Kept", phones: [], emails: [] }],
      skipped: 2,
    })
  })

  it("reads Google and Outlook CSV exports", async () => {
    const google = lines(
      "First Name,Middle Name,Last Name,Notes,E-mail 1 - Label,E-mail 1 - Value,Phone 1 - Label,Phone 1 - Value",
      'Ana,,Silva,"Two\nlines",* Home,ana@example.com,Mobile,+55 11 91234 5678 ::: +55 11 3456 7890',
    )
    const outlook = lines(
      "First Name;Last Name;E-mail Address;E-mail Display Name;Mobile Phone",
      'Ben;"O\'Neil";ben@example.com;Ben (work);0712 345 678',
    )

    expect(await cardsIn(google)).toEqual([
      {
        name: "Ana Silva",
        phones: ["+55 11 91234 5678", "+55 11 3456 7890"],
        emails: ["ana@example.com"],
        note: "Two\nlines",
      },
    ])
    expect(await cardsIn(outlook)).toEqual([
      { name: "Ben O'Neil", phones: ["0712 345 678"], emails: ["ben@example.com"] },
    ])
  })

  it("merges entries that share a number in any format, and only the same number", async () => {
    const britain = lines(
      "Name,Phone,Email",
      "Cy,+44 7911 123456,",
      "Cy Work,07911 123456,cy@work.example",
      "Dee,,",
      "Dee,,",
    )
    const iran = lines("Name,Phone", "Sara,0912 345 6789", "Lea,+49 151 2345 6789")

    expect((await parseContacts(britain, "GB")).cards).toEqual([
      { name: "Cy", phones: ["+44 7911 123456"], emails: ["cy@work.example"] },
      { name: "Dee", phones: [], emails: [] },
    ])
    expect((await parseContacts(iran, "IR")).cards).toEqual([
      { name: "Sara", phones: ["+98 912 345 6789"], emails: [] },
      { name: "Lea", phones: ["+49 1512 3456789"], emails: [] },
    ])
  })

  it("reads back the contacts it exports, without their private notes", async () => {
    const people = [
      { label: "Kenji; Sato,\nJr.", phones: ["+81 90 1234 5678"], note: "Private" },
      { label: "Mina", emails: ["mina@example.com"] },
    ]

    expect(await cardsIn(await toVCards(people))).toEqual([
      { name: "Kenji; Sato, Jr.", phones: ["+81 90 1234 5678"], emails: [] },
      { name: "Mina", phones: [], emails: ["mina@example.com"] },
    ])
  })
})

describe("decodeContactFile", () => {
  const persian = "Name\r\nعلی رضایی\r\n"

  it("follows a byte order mark and otherwise prefers UTF-8", () => {
    const utf16 = new Uint8Array([0xff, 0xfe, ...Buffer.from(persian, "utf16le")])

    expect(decodeContactFile(utf16, "windows-1252")).toBe(persian)
    expect(decodeContactFile(new TextEncoder().encode(persian), "windows-1256")).toBe(persian)
  })

  it("falls back to the legacy Windows encoding of the app's language", () => {
    const windows1256 = new Uint8Array([
      ...Buffer.from("Name\r\n"),
      ...[0xda, 0xe1, 0xed, 0x20, 0xd1, 0xd6, 0xc7, 0xed, 0xed],
      ...Buffer.from("\r\n"),
    ])
    const windows1252 = new Uint8Array(Buffer.from("Name\r\nJürgen Müller\r\n", "latin1"))

    expect(decodeContactFile(windows1256, "windows-1256")).toBe("Name\r\nعلي رضايي\r\n")
    expect(decodeContactFile(windows1252, "windows-1252")).toBe("Name\r\nJürgen Müller\r\n")
  })
})

describe("readDetail", () => {
  it("tells phones, emails and handles apart, and reads handles from profile links", () => {
    expect(readDetail(" +98 912 345 6789 ")).toEqual({ kind: "phones", value: "+98 912 345 6789" })
    expect(readDetail("sara@example.com")).toEqual({ kind: "emails", value: "sara@example.com" })
    expect(readDetail("@dj.sina")).toEqual({ kind: "handles", value: "@dj.sina" })
    expect(readDetail("sina_beats")).toEqual({ kind: "handles", value: "@sina_beats" })
    expect(readDetail("https://www.instagram.com/dj.sina/?hl=en")).toEqual({
      kind: "handles",
      value: "instagram.com/dj.sina",
    })
    expect(readDetail("telegram.me/@SinaBeats")).toEqual({
      kind: "handles",
      value: "t.me/SinaBeats",
    })
    expect(readDetail("youtube.com/sina")).toBeNull()
    expect(readDetail("not a handle!")).toBeNull()
    expect(readDetail("12")).toBeNull()
  })

  it("treats the same handle in any case as one", () => {
    expect(mergeDetails(["@Dj.Sina"], ["@dj.sina", "@other"])).toEqual(["@Dj.Sina", "@other"])
    expect(mergeDetails(["x.com/Sina"], ["x.com/sina", "instagram.com/sina"])).toEqual([
      "x.com/Sina",
      "instagram.com/sina",
    ])
  })
})

describe("describeHandle", () => {
  it("names the platform and links to the profile", () => {
    expect(describeHandle("soundcloud.com/dj-sina")).toEqual({
      name: "@dj-sina",
      platform: "SoundCloud",
      href: "https://soundcloud.com/dj-sina",
    })
    expect(describeHandle("tiktok.com/sina")).toMatchObject({ href: "https://tiktok.com/@sina" })
    expect(describeHandle("@sina")).toEqual({ name: "@sina", platform: null, href: null })
  })
})
