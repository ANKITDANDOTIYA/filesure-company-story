import { it, expect } from "vitest"
import { processDataset } from "../../src/domain/process"
import { calendar, paise, period } from "../../src/domain/normalize"

const account = {
  id: "a",
  form: "Accounts",
  filed: "2011-10-25",
  financial_year: "2010-11",
  revenue: 100,
  profit: -10,
  unit: "rupees",
}
const next = {
  ...account,
  id: "b",
  filed: "2012-10-25",
  financial_year: "2011-12",
  revenue: 200,
  profit: 10,
}
const run = (...filings: unknown[]) => processDataset({ company: "Example", filings }).report!
it.each([null, [], {}, 42, "{}", { filings: null }, { filings: [{}, false, 1] }])(
  "rejects invalid inputs %#",
  (input) => {
    expect(processDataset(input).status).toBe("invalid")
  },
)
it("distinguishes empty from malformed", () =>
  expect(processDataset({ filings: [] }).status).toBe("empty"))
it("isolates malformed rows, missing names, unknown types and extra fields", () => {
  const r = processDataset({
    extra: 1,
    filings: [null, { ...account, extra: true }, { ...next, form: "Other" }],
  })
  expect(r.status).toBe("partial")
  expect(r.report?.summary.company).toBeNull()
  expect(r.report?.timeline.some((t) => t.kind === "unknown")).toBe(true)
  expect(r.report?.financials[0].profit).toBe(-1000)
  expect(r.report?.issues.filter((i) => i.category === "schema").length).toBeGreaterThanOrEqual(5)
})
it("parses calendar dates and consecutive years strictly", () => {
  expect(calendar("29/02/2000")).toBe("2000-02-29")
  for (const date of [
    "1900-02-29",
    "2024-02-30",
    "00/05/2022",
    "01/13/2019",
    "2021-4-1",
    "0000-01-01",
  ])
    expect(calendar(date)).toBeNull()
  expect(period("1999-00")).toBe(1999)
  expect(period("2010-12")).toBeNull()
  expect(run({ ...account, filed: "2021-02-29" }).issues.some((i) => i.category === "date")).toBe(
    true,
  )
})
it("converts supported units without binary rounding and rejects excess precision", () => {
  expect(paise(0.29, "rupees")).toBe(29)
  expect(paise(-2.43, "lakhs")).toBe(-24300000)
  expect(paise(1e-9, "crores")).toBe(1)
  expect(paise(0.001, "rupees")).toBeNull()
  expect(paise(Number.MAX_VALUE, "rupees")).toBeNull()
})
it("keeps unsupported units and bad values out of arithmetic", () => {
  const bad = run({ ...account, unit: "millions" })
  expect(bad.financials[0].revenue).toBeNull()
  expect(bad.issues.some((i) => i.category === "unit")).toBe(true)
  for (const profit of ["5", undefined, null, Infinity, NaN, false])
    expect(run({ ...account, profit }).financials[0]).toMatchObject({
      profit: null,
      revenue: 10000,
      marginPct: null,
    })
})
it("merges equivalent date and unit representations", () => {
  const r = run(account, {
    ...account,
    filed: "25/10/2011",
    unit: "lakhs",
    revenue: 0.001,
    profit: -0.0001,
  })
  expect(r.timeline).toHaveLength(1)
  expect(r.financials[0].selected).toHaveLength(2)
})
it("quarantines conflicting IDs without losing the next year", () => {
  const r = run(account, { ...account, profit: 2 }, next)
  expect(r.financials[0]).toMatchObject({ state: "unresolved", profit: null })
  expect(r.financials[1].revenueYoYPct).toBeNull()
  expect(r.issues.some((i) => i.category === "idConflict")).toBe(true)
})
it("only accepts an unambiguous later valid revision", () => {
  const revision = { ...account, id: "r", note: "Revised", filed: "2011-12-01", revenue: 300 }
  expect(run(revision, account).summary.latestRevenue).toBe(30000)
  for (const patch of [
    { note: "" },
    { filed: account.filed },
    { filed: "bad" },
    { profit: null },
    { filed: "2011-09-01" },
  ])
    expect(run(account, { ...revision, ...patch }).financials[0].state).toBe("unresolved")
  expect(run(account, revision, { ...revision, id: "r2", profit: 6 }).financials[0].state).toBe(
    "unresolved",
  )
})
it("does not divide by nonpositive denominators or classify break-even as profitable", () => {
  for (const revenue of [0, -100]) {
    const r = run({ ...account, revenue, profit: 0 }, next)
    expect(r.financials[0].marginPct).toBeNull()
    expect(r.financials[1].revenueYoYPct).toBeNull()
    expect(r.summary.profitableYears).toEqual([2011])
    expect(r.summary.lossMakingYears).toEqual([])
  }
})
it("makes review limits configurable without changing reported amounts", () => {
  const data = { company: "Test", filings: [account, next] }
  const check = (increasePct: number) => processDataset(data, { increasePct })
  expect(check(-1).status).toBe("invalid")
  expect(check(100).report?.issues.some((i) => i.category === "movement")).toBe(false)
  expect(check(99).report?.issues.some((i) => i.category === "movement")).toBe(true)
  expect(check(99).report?.summary.latestRevenue).toBe(20000)
})
it("matches loans only with a strictly earlier compatible registration", () => {
  const loan = {
    form: "Loan registered",
    id: "l",
    lender: "Bank",
    amount_inr: 300,
    filed: "2011-02-10",
    financial_year: null,
  }
  const paid = { ...loan, form: "Loan repaid", id: "p", filed: "2011-03-01" }
  const warning = (...rows: unknown[]) =>
    run(...rows).issues.some((i) => i.category === "loanChronology")
  expect(warning(paid, loan)).toBe(false)
  expect(warning(paid)).toBe(true)
  expect(warning(paid, { ...loan, amount_inr: 3 })).toBe(true)
  expect(warning(paid, { ...loan, filed: paid.filed })).toBe(true)
})
it("handles a large duplicate group without pairwise comparisons", () => {
  const rows = Array.from({ length: 10000 }, () => account)
  expect(run(...rows).financials[0].selected).toHaveLength(rows.length)
})
it("retains raw account evidence and normalized paise", () => {
  const row = { ...account, unit: "Crores", revenue: 0.21 }
  expect(run(row).history[0]).toMatchObject({
    original: { unit: "Crores", revenue: 0.21, profit: -10 },
    revenue: 210000000,
  })
})
it("does not silently substitute prior figures for a disputed latest period", () => {
  const r = run(account, next, { ...next, id: "other", profit: 20 })
  expect(r.summary.latestRevenue).toBeNull()
  expect(r.financials[1].state).toBe("unresolved")
})
it("withholds matching allotments with distinct IDs", () => {
  const row = {
    id: "1",
    filed: "2021-02-01",
    form: "Share allotment",
    financial_year: null,
    shares: 5,
    raised_inr: 100,
  }
  expect(run(row, { ...row, id: "2" }).summary.recordedEquityRaised).toBeNull()
  expect(run(row, row).summary.recordedEquityRaised?.value).toBe(10000)
})
it("reports dates before incorporation or year end", () => {
  const r = run(
    { ...account, filed: "2010-01-01" },
    {
      id: "inc",
      form: "Incorporation",
      directors: ["M"],
      capital_inr: 100,
      filed: "2010-02-01",
      financial_year: null,
    },
  )
  expect(r.issues.filter((i) => i.category === "order")).toHaveLength(2)
})
it("allows a complete report with no warnings", () => {
  const ret = {
    id: "r",
    form: "Annual return",
    financial_year: account.financial_year,
    filed: "2011-11-01",
    shareholders: 2,
  }
  expect(processDataset({ company: "Test", filings: [account, ret] }).status).toBe("ok")
})
