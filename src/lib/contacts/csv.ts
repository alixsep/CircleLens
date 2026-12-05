import type { RawCard } from "./index"

const COLUMNS = {
  name: /^(name|full name|display name)$/,
  given: /^(first|given) name$/,
  additional: /^(middle|additional) name$/,
  family: /^(last|family|sur) ?name$/,
  organization: /^(company|organi[sz]ation( 1 -)? name)$/,
  phone: /^(?!.*\b(type|label)\b).*\b(phone|mobile|tel)\b/,
  email: /^(?!.*\b(type|label|display)\b).*\be-?mail\b/,
  note: /^notes?$/,
}

type Column = keyof typeof COLUMNS

export async function parseCsv(text: string): Promise<RawCard[]> {
  const { default: Papa } = await import("papaparse")
  const [header = [], ...rows] = Papa.parse<string[]>(text, { skipEmptyLines: "greedy" }).data
  const columns = header.map((title) => {
    const normalized = title.trim().toLowerCase()
    return (Object.keys(COLUMNS) as Column[]).find((column) => COLUMNS[column].test(normalized))
  })

  return rows.map((row) => {
    const cells = (column: Column) =>
      row
        .filter((_, index) => columns[index] === column)
        .flatMap((cell) => cell.split(/\s*:::\s*/))
        .filter((cell) => cell.trim())
    const [name = ""] = cells("name")
    const composed = [...cells("given"), ...cells("additional"), ...cells("family")].join(" ")

    return {
      name: name || composed || (cells("organization")[0] ?? ""),
      phones: cells("phone"),
      emails: cells("email"),
      note: cells("note").join("\n"),
    }
  })
}
