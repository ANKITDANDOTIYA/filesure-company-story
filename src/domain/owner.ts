import type {
  OwnerInsight,
  FinancialYearRecord as Year,
  NormalizedFiling as Filing,
  Source,
} from "./types"
import type { Issues } from "./issues"
import { amount, date, fy, outcome, pct } from "./format"

function result(y: Year) {
  const parts = [
    y.revenue === null ? "" : "revenue of " + amount(y.revenue),
    y.profit === null ? "" : outcome(y.profit),
  ]
  return parts.filter(Boolean).join(" and ")
}

export function ownerStory(rows: Filing[], years: Year[], issues: Issues) {
  const notes: OwnerInsight[] = []
  const evidence = new Map(rows.flatMap((r) => r.sources.map((s) => [s.index, r] as const)))
  const review = new Set(
    issues.items.filter((i) => i.category === "movement" && i.severity !== "info").map((i) => i.id),
  )
  const flagged = (y: Year) => y.issueIds.some((id) => review.has(id))
  const add = (
    year: number,
    title: string,
    value: string,
    kind: OwnerInsight["kind"],
    sources: readonly Source[],
    featured = false,
    links: readonly string[] = [],
  ) => {
    const refs = [...new Map(sources.map((s) => [s.index, s])).values()]
    if (!refs.length) return
    notes.push({
      year,
      title,
      value,
      kind,
      sources: refs,
      featured,
      issueIds: [...new Set([...issues.links(refs), ...links])],
    })
  }
  const starts = rows.filter((r) => r.kind === "incorporation")
  const first = years.find((y) => y.selected.length && result(y))
  const last = years.at(-1)
  const start = starts.length === 1 ? starts[0] : undefined
  const formation = start
    ? "The company was formed" +
      (start.capital !== null ? " with " + amount(start.capital) + " in initial capital" : "") +
      "."
    : ""
  if (first && first !== last) {
    add(
      first.fy,
      start ? "How it started" : "First available results",
      [formation, "The first available figures show " + result(first) + " in " + fy(first.fy) + "."]
        .filter(Boolean)
        .join(" "),
      "Reported",
      [...(start?.sources ?? []), ...first.selected],
      true,
    )
  }
  let turn = false
  const shares = rows.filter((r) => r.kind === "allotment" && r.raised !== null)
  const share = shares.length === 1 ? shares[0] : undefined
  if (share?.kind === "allotment" && share.raised !== null && share.filed) {
    const y = Number(share.filed.slice(0, 4)) - Number(share.filed.slice(5, 7) < "04")
    add(
      y,
      "Money raised from shares",
      "The company reported raising " +
        amount(share.raised) +
        " by issuing " +
        (share.shares === null ? "" : share.shares.toLocaleString("en-IN") + " ") +
        "shares. The record was filed on " +
        date(share.filed) +
        ".",
      "Reported",
      share.sources,
      true,
    )
  }
  // Filing dates establish when changes were reported, not when they took effect.
  const changesByDate = new Map<string, Filing[]>()
  for (const r of rows) {
    if (!r.filed || (r.kind !== "directorJoined" && r.kind !== "directorLeft") || !r.name) continue
    const changes = changesByDate.get(r.filed) ?? []
    changes.push(r)
    changesByDate.set(r.filed, changes)
  }
  for (const [day, changes] of changesByDate) {
    if (changes.length !== 2) continue
    const left = changes.find((r) => r.kind === "directorLeft")
    const joined = changes.find((r) => r.kind === "directorJoined")
    if (!left || !joined || !("name" in left) || !("name" in joined)) continue
    add(
      Number(day.slice(0, 4)) - Number(day.slice(5, 7) < "04"),
      "Board changes",
      "On " +
        date(day) +
        ", the company reported that " +
        left.name +
        " left the board and " +
        joined.name +
        " joined it.",
      "Reported",
      [...left.sources, ...joined.sources],
    )
  }
  for (const issue of issues.items) {
    if (issue.category !== "loanChronology") continue
    const related = issue.sources.map((s) => evidence.get(s.index))
    const paid = related.find((r) => r?.kind === "loanRepaid")
    const loan = related.find((r) => r?.kind === "loanRegistered")
    if (
      !paid?.filed ||
      !loan?.filed ||
      !("amount" in loan) ||
      loan.amount === null ||
      !loan.lender ||
      new Set(related).size !== 2
    )
      continue
    add(
      Number(loan.filed.slice(0, 4)) - Number(loan.filed.slice(5, 7) < "04"),
      "Check the loan dates",
      "A repayment was filed on " +
        date(paid.filed) +
        " and a loan registration on " +
        date(loan.filed) +
        ". Both list " +
        loan.lender +
        " and " +
        amount(loan.amount) +
        ". We cannot tell whether they concern the same loan or how much is still owed.",
      "Check figures",
      issue.sources,
    )
  }
  let gap = false
  for (let i = 0; i < years.length; i++) {
    const y = years[i],
      p = years[i - 1]
    if (y.state === "missing") {
      // One finding for a contiguous gap. Its evidence is the surrounding periods.
      const begin = i
      while (years[i + 1]?.state === "missing") i++
      const after = years[i + 1]
      if (p && after) {
        const period = begin === i ? fy(y.fy) : fy(y.fy) + " through " + fy(years[i].fy)
        const before =
          p.profit === null
            ? ""
            : "The company reported " + outcome(p.profit) + " in " + fy(p.fy) + ". "
        add(
          y.fy,
          "A gap in the accounts",
          before +
            "The available accounts skip " +
            period +
            ". We cannot compare " +
            fy(after.fy) +
            " with the year before it.",
          "Missing records",
          [...p.selected, ...p.alternatives, ...after.selected, ...after.alternatives],
          !gap,
          y.issueIds,
        )
        gap = true
      }
      continue
    }
    if (y.state === "revised" && y.alternatives.length) {
      const original = evidence.get(y.alternatives[0].index)
      if (original?.kind === "accounts") {
        const changes: string[] = []
        if (original.revenue !== null && y.revenue !== null && original.revenue !== y.revenue)
          changes.push("revenue from " + amount(original.revenue) + " to " + amount(y.revenue))
        if (original.profit !== null && y.profit !== null && original.profit !== y.profit)
          changes.push(
            original.profit > 0 && y.profit > 0
              ? "profit from " + amount(original.profit) + " to " + amount(y.profit)
              : "the result from " + outcome(original.profit) + " to " + outcome(y.profit),
          )
        const single = new Set(y.alternatives.map((s) => evidence.get(s.index))).size === 1
        add(
          y.fy,
          "Updated figures for " + fy(y.fy),
          single && changes.length
            ? "The revised accounts changed " +
                changes.join(" and ") +
                ". This report uses the update."
            : "The company submitted revised figures. This report uses the later statement.",
          "Reported",
          [...y.alternatives, ...y.selected],
        )
      }
    }
    if (!p || !p.selected.length || !y.selected.length) continue
    const turnaround = p.profit !== null && p.profit < 0 && y.profit !== null && y.profit > 0
    const shift = y.revenueYoYPct
    const unusual = flagged(y) && y.issueIds.some((id) => review.has(id) && p.issueIds.includes(id))
    // Editorial threshold only. Review warnings use the separate configured limits.
    const change = shift !== null && (Math.abs(shift) >= 25 || unusual)
    if (!turnaround && !change && !unusual) continue
    const words: string[] = []
    if (turnaround)
      words.push(
        "The company went from " +
          outcome(p.profit!) +
          " in " +
          fy(p.fy) +
          " to " +
          outcome(y.profit!) +
          " in " +
          fy(y.fy) +
          ".",
      )
    if (shift !== null && change && shift !== 0)
      words.push(
        "Reported revenue " +
          (shift > 0 ? "rose" : "fell") +
          " " +
          pct(Math.abs(shift)) +
          ", from " +
          amount(p.revenue!) +
          " to " +
          amount(y.revenue!) +
          ".",
      )
    if (unusual)
      words.push(
        "Verify the reported amounts and units for " +
          fy(p.fy) +
          " and " +
          fy(y.fy) +
          " before relying on this comparison.",
      )
    add(
      y.fy,
      unusual ? "Unusual change" : turnaround ? "From loss to profit" : "Revenue change",
      words.join(" "),
      unusual ? "Check figures" : "Calculated",
      [...p.selected, ...y.selected],
      turnaround && !turn && !unusual,
    )
    if (turnaround && !unusual) turn = true
  }
  if (last && result(last)) {
    const prior = years.at(-2)
    const check = flagged(last)
    add(
      last.fy,
      "Latest reported results",
      "In " +
        fy(last.fy) +
        ", the company reported " +
        result(last) +
        "." +
        (check ? " Verify the figures before comparing years." : ""),
      check ? "Check figures" : "Reported",
      [...last.selected, ...(check && prior ? prior.selected : [])],
      true,
    )
  }
  return notes.sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity))
}
