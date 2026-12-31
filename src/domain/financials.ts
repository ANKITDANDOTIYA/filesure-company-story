import type { FinancialYearRecord } from "./types"
import type { Selection } from "./resolve"
import type { Issues } from "./issues"
import { label } from "./normalize"

export function financials(periods: Map<number, Selection>, issues: Issues) {
  const years: FinancialYearRecord[] = []
  if (!periods.size) return years
  const first = Math.min(...periods.keys())
  const last = Math.max(...periods.keys())
  for (let fy = first; fy <= last; fy++) {
    const selection = periods.get(fy)
    const account = selection?.chosen
    const revenue = account?.revenue ?? null
    const profit = account?.profit ?? null
    const prev = years.at(-1)
    const selected = account?.sources ?? []
    const alternatives = selection?.alternatives ?? []
    const issueIds = issues.links([...selected, ...alternatives])
    if (!selection)
      issueIds.push(
        issues.add(
          "coverage",
          label(fy) + " accounts are absent from the dataset.",
          [],
          "retain",
          "We leave this year blank and skip comparisons that need its figures.",
        ),
      )
    if (revenue !== null && revenue <= 0)
      issueIds.push(
        issues.add(
          "movement",
          label(fy) + " reports zero or negative revenue.",
          selected,
          "retain",
          "We do not calculate a profit margin or use this amount to measure growth next year.",
          revenue === 0 ? "info" : "warning",
        ),
      )
    const delta = profit !== null && prev?.profit != null ? profit - prev.profit : null
    if (delta !== null && !Number.isSafeInteger(delta))
      issueIds.push(
        issues.add("precision", "Profit change exceeds safe integer range.", selected, "exclude"),
      )
    years.push({
      fy,
      selected,
      alternatives,
      filed: account?.filed ?? null,
      revenue,
      profit,
      issueIds,
      state: !selection
        ? "missing"
        : !account
          ? "unresolved"
          : account.revised
            ? "revised"
            : "reported",
      marginPct:
        revenue !== null && revenue > 0 && profit !== null ? (profit * 100) / revenue : null,
      revenueYoYPct:
        revenue !== null && prev?.revenue != null && prev.revenue > 0
          ? ((revenue - prev.revenue) * 100) / prev.revenue
          : null,
      profitChange: Number.isSafeInteger(delta) ? delta : null,
    })
  }
  return years
}
