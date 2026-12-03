const MS_PER_DAY = 86_400_000

export function toIsoDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0")

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function fromIsoDate(date: string) {
  const [year, month, day] = date.split("-").map(Number)

  return new Date(year, month - 1, day)
}

export function getMsUntilTomorrow(now: Date) {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)

  return tomorrow.getTime() - now.getTime()
}

export function getDaysBetween(from: string, to: string) {
  return Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY))
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * MS_PER_DAY).toISOString().slice(0, 10)
}
