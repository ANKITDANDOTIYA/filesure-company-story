import { it, expect } from "vitest"
import { readFileSync } from "node:fs"
import raw from "../../data/filings.json"
import { processDataset } from "../../src/domain/process"

const result = processDataset(raw)
if (!result.report) throw Error("Expected a report")
const { summary, financials, issues, history, timeline } = result.report

it("matches every audited FY, INR amount, margin and date including the gap", () => {
  const rows = readFileSync("docs/DATA_AUDIT.md", "utf8")
    .split(/\r?\n/)
    .filter((s) => /^\| \d{4}–\d{2} \|/.test(s))
  const parse = (s: string) =>
    s === "—" ? null : Number(s.replaceAll(",", "").replace("−", "-").replace("%", ""))
  expect(rows).toHaveLength(9)
  expect(
    financials.map((y) => [
      y.fy,
      y.filed,
      y.revenue === null ? null : y.revenue / 100,
      y.profit === null ? null : y.profit / 100,
      y.marginPct === null ? null : Number(y.marginPct.toFixed(2)),
    ]),
  ).toEqual(
    rows.map((row) => {
      const [year, , date, , , revenue, profit, margin] = row
        .split("|")
        .slice(1)
        .map((x) => x.trim())
      return [
        +year.slice(0, 4),
        date === "—" ? null : date,
        parse(revenue),
        parse(profit),
        parse(margin),
      ]
    }),
  )
})
it("preserves sources including duplicate and revised history", () => {
  expect(result.status).toBe("partial")
  expect(history).toHaveLength(19)
  expect(timeline).toHaveLength(18)
  expect(financials[2].selected.map((r) => r.index)).toEqual([6, 7])
  expect(financials[5]).toMatchObject({
    state: "revised",
    selected: [{ filingId: "S1171" }],
    alternatives: [{ filingId: "S1166" }],
  })
  expect(history[12]).toMatchObject({ unit: "lakhs", revenue: 4029000000, profit: 315000000 })
  expect(raw.filings[6].filed).toBe("29/10/2019")
})
it("computes latest figures, profit years and comparable changes", () => {
  expect(summary).toMatchObject({
    latestAccountsFY: 2024,
    latestRevenue: 11246000000,
    latestProfit: 1023000000,
    profitableYears: [2017, 2018, 2021, 2022, 2023, 2024],
    lossMakingYears: [2016, 2019],
    recordedEquityRaised: { value: 450000000 },
    lastShareholders: { value: { count: 5, fy: 2022 } },
  })
  expect(financials[5].revenueYoYPct).toBeNull()
  expect(financials[7].revenueYoYPct).toBeCloseTo(-98.6, 2)
  expect(financials[8].revenueYoYPct).toBeCloseTo(12521.77, 2)
})
it("flags both suspicious intervals, loan chronology and order", () => {
  expect(issues.filter((i) => i.category === "movement")).toHaveLength(2)
  expect(issues.filter((i) => i.category === "order")).toHaveLength(2)
  expect(
    issues
      .find((i) => i.category === "loanChronology")
      ?.affectedFilingIds.slice()
      .sort(),
  ).toEqual(["S1102", "S1190"])
  expect(new Set(issues.map((i) => i.id)).size).toBe(issues.length)
  expect(JSON.parse(JSON.stringify(result))).toEqual(result)
})
it("is deterministic, does not mutate input and preserves financial selection after reversal", () => {
  const input = structuredClone(raw)
  expect(processDataset(input)).toEqual(result)
  expect(input).toEqual(raw)
  const reversed = processDataset({ ...raw, filings: input.filings.reverse() }).report!
  expect(reversed.financials.map((y) => y.revenue)).toEqual(financials.map((y) => y.revenue))
})
