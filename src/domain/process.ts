import { z } from "zod"
import { Issues } from "./issues"
import { envelope, text, validateRow } from "./validate"
import { resolveDuplicates, resolveRevisions } from "./resolve"
import { financials } from "./financials"
import { detect, defaults, type Thresholds } from "./anomalies"
import { story } from "./story"
import type { ProcessingResult } from "./types"

const settings = z
  .object({
    declinePct: z.number().min(0).max(100).default(defaults.declinePct),
    increasePct: z.number().nonnegative().default(defaults.increasePct),
  })
  .strict()

export function processDataset(
  input: unknown,
  options: Partial<Thresholds> = {},
): ProcessingResult {
  const issues = new Issues()
  const limits = settings.safeParse(options)
  const root = envelope.safeParse(input)
  if (!root.success || !limits.success) {
    issues.add(
      "input",
      !root.success
        ? "Expected an object containing a filings array."
        : "Invalid movement thresholds.",
      [],
      "exclude",
      "Cannot process this input.",
      "error",
    )
    return { status: "invalid", report: null, issues: issues.items }
  }
  const { filings, company, note, ...extras } = root.data
  const name = text.safeParse(company).data ?? null
  const sourceNote = text.safeParse(note).data ?? null
  if (!name) issues.add("schema", "Company name unavailable.")
  if (note !== undefined && !sourceNote) issues.add("schema", "Invalid dataset note.")
  if (Object.keys(extras).length)
    issues.add("schema", "Unexpected dataset fields: " + Object.keys(extras).join(", "))
  const history = filings.map((r, index) => validateRow(r, index, issues)).filter((r) => r !== null)
  if (!history.length) {
    issues.add(
      "coverage",
      filings.length ? "No classifiable filings." : "The filings array is empty.",
    )
    return { status: filings.length ? "invalid" : "empty", report: null, issues: issues.items }
  }
  const { unique, conflicts } = resolveDuplicates(history, filings, issues)
  const years = financials(resolveRevisions(unique, conflicts, issues), issues)
  detect(history, unique, years, issues, limits.data)
  for (const year of years) {
    year.issueIds = [
      ...new Set([...year.issueIds, ...issues.links([...year.selected, ...year.alternatives])]),
    ]
  }
  const { timeline, summary } = story(name, sourceNote, unique, conflicts, years, issues)
  return {
    status: issues.items.some((i) => i.severity !== "info") ? "partial" : "ok",
    report: {
      timeline,
      summary,
      history,
      financials: years,
      issues: issues.items,
      rawCount: filings.length,
    },
  }
}
