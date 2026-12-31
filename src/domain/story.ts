import type {
  CompanySummary,
  Fact,
  FinancialYearRecord,
  NormalizedFiling as Filing,
  Source,
  TimelineEvent,
} from "./types"
import { label } from "./normalize"
import { sources } from "./resolve"
import type { Issues } from "./issues"

import { amount, outcome } from "./format"
import { ownerStory } from "./owner"

function describe(r: Filing): [string, string] {
  switch (r.kind) {
    case "accounts": {
      const details = [
        r.revenue === null ? "" : "Revenue of " + amount(r.revenue),
        r.profit === null ? "" : outcome(r.profit),
      ].filter(Boolean)
      return [
        r.revised ? "Updated financial results" : "Financial results",
        (r.fy ? label(r.fy) : "Period unavailable") +
          " · " +
          (details.join(" and ") || "Amounts unavailable"),
      ]
    }
    case "incorporation":
      return [
        "Company formation",
        [
          r.capital === null ? "" : "Initial capital of " + amount(r.capital),
          r.directors?.length ? "Directors listed: " + r.directors.join(", ") : "",
        ]
          .filter(Boolean)
          .join(". "),
      ]
    case "allotment":
      return [
        "New shares issued",
        r.raised === null
          ? "Amount raised unavailable."
          : "The company raised " +
            amount(r.raised) +
            (r.shares === null
              ? " by issuing shares."
              : " by issuing " + r.shares.toLocaleString("en-IN") + " shares."),
      ]
    case "directorJoined":
      return ["Director appointment", r.name ? r.name + " joined the board." : "Name unavailable."]
    case "directorLeft":
      return ["Director departure", r.name ? r.name + " left the board." : "Name unavailable."]
    case "loanRegistered":
    case "loanRepaid": {
      const repayment = r.kind === "loanRepaid"
      const what = repayment ? "a repayment" : "a loan"
      return [
        repayment ? "Repayment reported" : "Borrowing registered",
        "The filing records " +
          what +
          (r.amount === null ? "" : " of " + amount(r.amount)) +
          (r.lender ? " with " + r.lender : "") +
          ". The remaining balance is unknown.",
      ]
    }
    case "return":
      return [
        "Shareholder update",
        r.shareholders === null
          ? "Count unavailable."
          : "The annual return listed " +
            r.shareholders +
            " shareholder" +
            (r.shareholders === 1 ? "" : "s") +
            " for this period.",
      ]
    case "unknown":
      return [
        r.originalForm ?? "Other filing",
        "The report does not interpret this type of record.",
      ]
  }
}
export function story(
  company: string | null,
  sourceNote: string | null,
  unique: Filing[],
  conflicts: Filing[],
  years: FinancialYearRecord[],
  issues: Issues,
) {
  const fact = <T>(value: T, refs: readonly Source[]): Fact<T> => ({
    value,
    sources: refs,
    issueIds: issues.links(refs),
  })
  const ordered = [...unique].sort(
    (a, b) =>
      (a.filed ?? "~").localeCompare(b.filed ?? "~") || a.sources[0].index - b.sources[0].index,
  )
  const timeline: TimelineEvent[] = ordered.map((r) => {
    const [title, detail] = describe(r)
    return {
      id: "event-" + r.sources[0].index,
      kind: r.kind,
      fy: r.fy,
      filed: r.filed,
      title,
      detail,
      sources: r.sources,
      issueIds: issues.links(r.sources),
    }
  })
  const starts = ordered.filter((r) => r.kind === "incorporation" && r.filed)
  const incorporation = starts.length === 1 ? starts[0] : undefined
  const last = ordered.filter((r) => r.filed).at(-1)
  const returns = unique
    .concat(conflicts)
    .filter((r) => r.kind === "return" && r.fy)
    .sort((a, b) => b.fy! - a.fy!)
  const ret = returns[0]
  const samePeriod = returns.filter((r) => r.fy === ret.fy)
  const blocked = new Set(conflicts)
  const agrees =
    ret?.kind === "return" &&
    samePeriod.every(
      (r) => r.kind === "return" && r.shareholders === ret.shareholders && !blocked.has(r),
    )
  const allotments = unique.filter((r) => r.kind === "allotment")
  const raised = allotments.reduce((sum, r) => sum + (r.raised ?? 0), 0)
  const complete =
    allotments.length &&
    !conflicts.some((r) => r.kind === "allotment") &&
    allotments.every((r) => r.raised !== null) &&
    Number.isSafeInteger(raised)
  if (!Number.isSafeInteger(raised))
    issues.add("precision", "Equity total exceeds safe range.", sources(allotments), "exclude")
  const latest = years.at(-1)
  const profits = years.filter((y) => y.profit !== null && y.profit > 0)
  const losses = years.filter((y) => y.profit !== null && y.profit < 0)
  const narrative = ownerStory(ordered, years, issues)
  const summary: CompanySummary = {
    company,
    sourceNote,
    narrative,
    incorporationFiled: incorporation?.filed
      ? fact(incorporation.filed, incorporation.sources)
      : null,
    latestFiled: last?.filed ? fact(last.filed, last.sources) : null,
    latestAccountsFY: latest?.selected.length ? latest.fy : null,
    latestRevenue: latest?.revenue ?? null,
    latestProfit: latest?.profit ?? null,
    profitableYears: profits.map((y) => y.fy),
    lossMakingYears: losses.map((y) => y.fy),
    firstReportedProfitFY: profits[0]?.fy ?? null,
    lastShareholders:
      ret?.kind === "return" && ret.fy && ret.shareholders !== null && agrees
        ? fact({ fy: ret.fy, count: ret.shareholders }, sources(samePeriod))
        : null,
    recordedEquityRaised: complete ? fact(raised, sources(allotments)) : null,
  }
  return { timeline, summary }
}
