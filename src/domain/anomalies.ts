import type { FinancialYearRecord, NormalizedFiling as Filing } from "./types"
import { group, sources } from "./resolve"
import { label } from "./normalize"
import type { Issues } from "./issues"

export const defaults = { declinePct: 90, increasePct: 1000 }
export type Thresholds = typeof defaults

export function detect(
  history: Filing[],
  unique: Filing[],
  years: FinancialYearRecord[],
  issues: Issues,
  limits: Thresholds,
) {
  let previous: Filing | undefined
  const starts = unique.filter((r) => r.kind === "incorporation" && r.filed)
  const start = starts.length === 1 ? starts[0] : undefined
  if (starts.length > 1)
    issues.add("order", "Multiple incorporation filings require review.", sources(starts))
  const predating: Filing[] = []
  for (const row of history) {
    if (!row.filed) continue
    if (previous?.filed && previous.filed > row.filed)
      issues.add(
        "order",
        "Source dates are out of order.",
        sources([previous, row]),
        "normalize",
        "Sort by filing date.",
        "info",
      )
    previous = row
    if (row.fy && row.filed < String(row.fy + 1) + "-03-31")
      issues.add("order", "Filing precedes the assumed financial year end.", row.sources)
    if (start?.filed && row.filed < start.filed) predating.push(row)
  }

  if (predating.length && start)
    issues.add(
      "order",
      "Filings predate the recorded incorporation filing.",
      sources([start, ...predating]),
    )
  const loans = unique.filter(
    (r) =>
      (r.kind === "loanRegistered" || r.kind === "loanRepaid") &&
      r.amount !== null &&
      r.lender &&
      r.filed,
  )
  for (const rows of group(
    loans,
    (r) => "lender" in r && JSON.stringify([r.lender?.toLowerCase(), r.amount]),
  ).values()) {
    const registrations = rows.filter((r) => r.kind === "loanRegistered")
    const earliest = registrations.reduce<string | null>(
      (date, r) => (!date || r.filed! < date ? r.filed : date),
      null,
    )
    const unmatched = rows.filter(
      (r) => r.kind === "loanRepaid" && (!earliest || r.filed! <= earliest),
    )
    if (unmatched.length)
      issues.add(
        "loanChronology",
        earliest
          ? "A repayment was filed on or before the earliest loan registration for the same lender and amount."
          : "A repayment appears without an earlier loan registration for the same lender and amount.",
        sources(unmatched.concat(registrations)),
        "retain",
        "We kept the records separate. They do not tell us how much the company still owes.",
      )
  }

  const returns = unique.filter((r) => r.kind === "return").filter((r) => r.fy !== null)
  for (const [fy, rows] of group(returns, (r) => r.fy!)) {
    const counts = new Set(rows.flatMap((r) => (r.shareholders === null ? [] : [r.shareholders])))
    if (counts.size > 1)
      issues.add(
        "periodConflict",
        label(fy) + " has different shareholder counts in its annual returns.",
        sources(rows),
        "exclude",
        "We kept both records and left the disputed shareholder count blank.",
      )
  }
  const covered = new Set(returns.map((r) => r.fy))
  const gaps = years.filter((y) => !covered.has(y.fy))
  if (gaps.length)
    issues.add(
      "coverage",
      "This dataset has no annual shareholder updates (annual returns) for " +
        gaps.map((y) => label(y.fy)).join(", ") +
        ".",
      sources(returns),
      "retain",
      "We show shareholder counts only for the years covered. These gaps do not establish that the company failed to file.",
    )

  const unusual = (pct: number) => pct < -limits.declinePct || pct > limits.increasePct
  for (let i = 1; i < years.length; i++) {
    const a = years[i - 1],
      b = years[i]
    const changes: string[] = []
    if (b.revenueYoYPct !== null && unusual(b.revenueYoYPct))
      changes.push("revenue " + b.revenueYoYPct.toFixed(2) + "%")
    if (a.profit !== null && a.profit > 0 && b.profit !== null && b.profit >= 0) {
      const pct = ((b.profit - a.profit) * 100) / a.profit
      if (unusual(pct)) changes.push("profit " + pct.toFixed(2) + "%")
    }
    if (changes.length) {
      const id = issues.add(
        "movement",
        label(a.fy) + " to " + label(b.fy) + ": " + changes.join(", ") + ".",
        [...a.selected, ...b.selected],
        "retain",
        "We kept the reported amounts. Check both years and their units before using this comparison.",
      )
      for (const y of [a, b]) y.issueIds = [...y.issueIds, id]
    }
  }
}
