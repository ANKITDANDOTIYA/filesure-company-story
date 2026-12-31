import { processDataset } from "../domain/process"
import { fy } from "../domain/format"
import type {
  CompanyStoryViewModel as Report,
  FinancialYearRecord as Year,
  TimelineEvent,
  OwnerInsight,
  Category,
} from "../domain/types"

export const maxBytes = 2 * 1024 * 1024
export const maxRows = 10000
export function decode(content: string, upload = false) {
  const input: unknown = JSON.parse(content)
  const raw =
    input && typeof input === "object" && "filings" in input && Array.isArray(input.filings)
      ? (input.filings as unknown[])
      : []
  if (upload && raw.length > maxRows) throw Error("Use a file with at most 10,000 rows.")
  const result = processDataset(input)
  return { result, raw }
}
export { fy, date, money, pct } from "../domain/format"
export type Point = Year & { warning: boolean }
export type Chapter = {
  year: number | null
  events: TimelineEvent[]
  notes: Insight[]
  account?: Point
}
export type Insight = OwnerInsight
export function present(r: Report) {
  const s = r.summary
  const warnings = r.issues.filter((i) => i.severity !== "info")
  const alerts = new Set(warnings.filter((i) => i.category === "movement").map((i) => i.id))
  const years = r.financials.map((y) => ({ ...y, warning: y.issueIds.some((i) => alerts.has(i)) }))
  const last = years.at(-1)
  const chapters = new Map<number | null, Chapter>()
  function chapter(year: number | null) {
    if (!chapters.has(year)) chapters.set(year, { year, events: [], notes: [] })
    return chapters.get(year)!
  }
  for (const y of years) chapter(y.fy).account = y
  for (const e of r.timeline) {
    const year =
      e.fy ?? (e.filed ? Number(e.filed.slice(0, 4)) - (e.filed.slice(5, 7) < "04" ? 1 : 0) : null)
    chapter(year).events.push(e)
  }
  for (const note of s.narrative) chapter(note.year).notes.push(note)
  const highlights = s.narrative.filter((i) => i.featured)
  const insights =
    highlights.length >= 5
      ? highlights.slice(0, 5)
      : [...highlights, ...s.narrative.filter((i) => !i.featured).slice(0, 5 - highlights.length)]
  const known = years.filter((y) => y.profit !== null).length
  const reported = years.filter((y) => y.selected.length).length
  const summary = years.length
    ? "Accounts available for " +
      reported +
      " of " +
      years.length +
      " financial years, " +
      fy(years[0].fy) +
      " to " +
      fy(years[years.length - 1].fy) +
      "."
    : "No accounts with a usable reporting period were found."
  return {
    years,
    warnings,
    last,
    insights,
    known,
    summary,
    chapters: [...chapters.values()].sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity)),
  }
}
export const why: Record<Category, string> = {
  input: "The report depends on a valid filings list.",
  schema: "Incomplete fields can hide details of an event.",
  date: "An incorrect filing date can make events appear in the wrong order.",
  unit: "The wrong scale can materially change the reported amount.",
  duplicate: "Repeated filings could inflate totals.",
  idConflict: "The same identifier no longer points to one reliable record.",
  revision: "Earlier figures may differ from the latest statement.",
  periodConflict: "Selecting an arbitrary statement would misrepresent the year.",
  coverage: "Missing records limit comparisons. They do not establish a failure to file.",
  order: "Reading rows in source order can misrepresent the sequence.",
  loanChronology: "The records cannot establish whether these refer to the same loan.",
  movement: "A large swing can distort growth comparisons. It does not prove a reporting error.",
  precision: "Rounding could change the reported amount.",
}
