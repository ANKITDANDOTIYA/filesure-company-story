import { describe, expect, it } from "vitest"
import { processDataset } from "../../src/domain/process"
import { calendar, period } from "../../src/domain/normalize"
import { decode, present } from "../../src/presentation/model"
import sample from "../../data/filings.json"

const a = {
  form: "Accounts",
  id: "a",
  financial_year: "2022-23",
  filed: "2023-06-15",
  unit: "rupees",
  revenue: 1200,
  profit: -60,
}
const b = {
  ...a,
  id: "b",
  financial_year: "2023-24",
  filed: "2024-06-15",
  revenue: 1500,
  profit: 225,
}
const revision = { ...a, id: "rev", filed: "2023-07-01", note: "Revised", profit: 50 }
const run = (...filings: unknown[]) => {
  const result = processDataset({ company: "Example", filings })
  if (!result.report) throw Error(JSON.stringify(result.issues))
  return result.report
}
const loan = {
  form: "Loan registered",
  id: "L",
  financial_year: null,
  amount_inr: 90,
  lender: "Sample",
  filed: "2023-04-01",
}
const paid = { ...loan, id: "P", form: "Loan repaid", filed: "2023-04-03" }

describe("Calendar boundaries", () => {
  it.each([
    ["2023-10-15", "2023-10-15"],
    ["04/05/2021", "2021-05-04"],
    ["29/02/2000", "2000-02-29"],
    ["2024-02-29", "2024-02-29"],
    ["1900-02-29", null],
    ["2021-02-29", null],
    ["31/04/2026", null],
    ["01/00/2026", null],
    ["2022-01-00", null],
    [null, null],
    [undefined, null],
    ["2024/04/01", null],
    ["1/2/2024", null],
    ["2024-05-01T00:00:00Z", null],
    ["0000-11-10", null],
  ])("interprets %s strictly", (raw, expected) => expect(calendar(raw)).toBe(expected))
  it("keeps numeric accounts but excludes a missing date from chronology", () => {
    const r = run({ ...a, filed: undefined })
    expect(r.timeline[0].filed).toBeNull()
    expect(r.summary.latestFiled).toBeNull()
    expect(r.financials[0].profit).toBe(-6000)
    expect(r.issues).toContainEqual(
      expect.objectContaining({ category: "date", severity: "warning", affectedFilingIds: ["a"] }),
    )
  })
  it("separates March 31 from April 1, independent of filing order", () => {
    const r = run(loan, { ...paid, filed: "2023-03-31" }, a)
    const chapters = present(r).chapters
    expect(chapters.map((c) => [c.year, c.events.map((e) => e.kind)])).toEqual([
      [2022, ["loanRepaid", "accounts"]],
      [2023, ["loanRegistered"]],
    ])
    expect(period("1999-00")).toBe(1999)
    expect(period("2022-24")).toBeNull()
  })
  it("flags a filing before year end, not one on the closing date", () => {
    const order = (filed: string) =>
      run({ ...a, filed }).issues.filter((i) => i.category === "order")
    expect(order("2023-03-30")).toHaveLength(1)
    expect(order("2023-03-31")).toHaveLength(0)
  })
})

describe("Monetary scale and precision", () => {
  it.each([
    { unit: "rupees", v: 0.29, expected: 29 },
    { unit: "rupees", v: 0, expected: 0 },
    { unit: "lakhs", v: -2.65, expected: -26500000 },
    { unit: "crores", v: 1.001, expected: 1001000000 },
    { unit: " LAKHS ", v: 1e-7, expected: 1 },
    { unit: "crores", v: 1e-9, expected: 1 },
  ])("$v $unit converts to exactly $expected paise", ({ unit, v, expected }) => {
    const r = run({ ...a, profit: v, unit })
    expect(r.summary.latestProfit).toBe(expected)
    expect(r.history[0]).toMatchObject({ original: { unit, profit: v } })
  })
  it.each([null, false, NaN, Infinity, -Infinity, "120", "", {}, []])(
    "refuses invalid numeric value %#",
    (v) => {
      const r = run({ ...a, revenue: v })
      expect(r.financials[0]).toMatchObject({ profit: -6000, revenue: null, marginPct: null })
      expect(
        r.issues.some((i) => i.category === "schema" && i.explanation.includes("revenue")),
      ).toBe(true)
    },
  )
  it.each([0.001, 1e20])("withholds unsafe rupees %s", (profit) => {
    const r = run({ ...a, profit })
    expect(r.summary.latestProfit).toBeNull()
    expect(r.issues.some((i) => i.category === "precision")).toBe(true)
  })
  it("keeps unknown units out of the series with the original value and pointer", () => {
    const r = run({ ...a, unit: "millions" })
    expect(r.financials[0]).toMatchObject({ profit: null, revenue: null })
    expect(r.issues.find((i) => i.category === "unit")?.originalValues).toEqual([
      { pointer: "/filings/0/unit", value: "millions" },
    ])
  })
})

describe("Reconciliation and evidence", () => {
  it.each([a, { ...a, filed: "15/06/2023" }])("merges equivalent source rows %#", (copy) => {
    const r = run(a, copy)
    expect(r.timeline).toHaveLength(1)
    expect(r.financials[0].selected.map((s) => s.index)).toEqual([0, 1])
    expect(r.issues.find((i) => i.category === "duplicate")?.handling.action).toBe("merge")
  })
  it("does not conflict on an exact duplicate with identical extra metadata", () => {
    const row = { ...a, metadata: { tags: ["one"] } }
    const r = run(row, structuredClone(row))
    expect(r.financials[0]).toMatchObject({ state: "reported", profit: -6000 })
    expect(r.financials[0].selected).toHaveLength(2)
    expect(r.issues.some((i) => i.category === "schema")).toBe(true)
  })
  it("does not silently merge unequal extra metadata", () => {
    const r = run({ ...a, extra: "first" }, { ...a, extra: "second" })
    expect(r.financials[0].state).toBe("unresolved")
  })
  it("keeps a conflicting ID out of both periods", () => {
    const r = run(a, { ...b, id: "a" })
    expect(r.financials.map((y) => [y.state, y.profit])).toEqual([
      ["unresolved", null],
      ["unresolved", null],
    ])
    expect(r.issues.find((i) => i.category === "idConflict")?.sources).toHaveLength(2)
  })
  it("selects a later revision even if it arrived first", () => {
    const r = run(revision, a)
    expect(r.financials[0]).toMatchObject({
      state: "revised",
      profit: 5000,
      selected: [{ index: 0 }],
      alternatives: [{ index: 1 }],
    })
    expect(r.history[1]).toMatchObject({ profit: -6000 })
  })
  it.each([
    { note: undefined },
    { profit: null },
    { filed: "31/02/2023" },
    { filed: a.filed },
    { unit: "unknown" },
    { id: " " },
    { id: undefined },
  ])("does not promote an ambiguous or invalid revision %#", (patch) => {
    const r = run(a, { ...revision, ...patch })
    expect(r.financials[0]).toMatchObject({ state: "unresolved", selected: [], profit: null })
    expect(r.issues.some((i) => i.category === "periodConflict")).toBe(true)
  })
  it("recognizes a repeated revision marker after trimming and case normalization", () => {
    const r = run(a, revision, { ...revision, note: " revised " })
    expect(r.financials[0].state).toBe("revised")
    expect(r.financials[0].selected).toHaveLength(2)
  })
  it("does not present conflicting shareholder counts as an issue-free dataset", () => {
    const ret = {
      id: "r",
      form: "Annual return",
      filed: "2023-08-01",
      financial_year: a.financial_year,
      shareholders: 2,
    }
    const r = run(a, ret, { ...ret, id: "r2", shareholders: 8 })
    expect(r.summary.lastShareholders).toBeNull()
    expect(
      r.issues.some(
        (i) =>
          i.severity !== "info" &&
          i.affectedFilingIds.includes("r") &&
          i.affectedFilingIds.includes("r2"),
      ),
    ).toBe(true)
  })
})

describe("Financial calculations", () => {
  it("sorts years and computes margins, growth and absolute profit change", () => {
    const r = run(b, a)
    expect(r.financials.map((y) => [y.fy, y.marginPct, y.revenueYoYPct, y.profitChange])).toEqual([
      [2022, -5, null, null],
      [2023, 15, 25, 28500],
    ])
    expect(r.summary.profitableYears).toEqual([2023])
    expect(r.summary.lossMakingYears).toEqual([2022])
  })
  it("uses zero only when reported, never as a missing value", () => {
    const r = run({ ...a, revenue: 0, profit: 0 }, b)
    expect(r.financials[0]).toMatchObject({ revenue: 0, profit: 0, marginPct: null })
    expect(r.financials[1].revenueYoYPct).toBeNull()
    expect(r.summary.lossMakingYears).toEqual([])
  })
  it("leaves two missing years and their dependent changes blank", () => {
    const r = run(a, { ...b, financial_year: "2025-26", filed: "2026-11-01" })
    expect(r.financials.map((y) => y.revenue)).toEqual([120000, null, null, 150000])
    expect(r.financials.every((y) => y.revenueYoYPct === null && y.profitChange === null)).toBe(
      true,
    )
    expect(r.financials.filter((y) => y.state === "missing")).toHaveLength(2)
  })
})

describe("Review flags and chronology", () => {
  it.each([
    [119, true],
    [120, false],
    [13200, false],
    [13201, true],
  ])("checks strict thresholds for revenue %s", (revenue, flag) => {
    const r = run(a, { ...b, revenue })
    expect(r.summary.latestRevenue).toBe(revenue * 100)
    const alerts = r.issues.filter((i) => i.category === "movement")
    expect(alerts).toHaveLength(flag ? 1 : 0)
    if (flag)
      expect(alerts[0]).toMatchObject({
        status: "needsReview",
        affectedFilingIds: ["a", "b"],
        handling: { action: "retain" },
      })
  })
  it("does not match a different amount at the same lender or the same amount at another lender", () => {
    const r = run(
      { ...loan, id: "small", amount_inr: 45 },
      { ...loan, id: "other", lender: "Other" },
      { ...loan, filed: "2023-04-05" },
      paid,
    )
    expect(r.issues.find((i) => i.category === "loanChronology")?.affectedFilingIds).toEqual([
      "P",
      "L",
    ])
    expect(r.timeline.filter((e) => e.kind === "loanRegistered")).toHaveLength(3)
  })
  it("accepts a preceding match among multiple loans regardless of array order", () => {
    const r = run(paid, { ...loan, id: "small", amount_inr: 45 }, loan)
    expect(r.issues.filter((i) => i.category === "loanChronology")).toHaveLength(0)
  })
  it("reports a repayment without a compatible registration", () => {
    expect(
      run(paid).issues.find((i) => i.category === "loanChronology")?.affectedFilingIds,
    ).toEqual(["P"])
  })
})

describe("Input boundaries", () => {
  it.each([null, {}, [], { filings: 42 }, { filings: null }])(
    "rejects invalid envelope %#",
    (input) => {
      expect(processDataset(input)).toMatchObject({
        status: "invalid",
        report: null,
        issues: [{ category: "input", severity: "error" }],
      })
    },
  )
  it("distinguishes empty data from invalid syntax", () => {
    expect(decode('{"company":"Example","filings":[]}').result.status).toBe("empty")
    expect(() => decode('{"filings":[}', true)).toThrow(SyntaxError)
    expect(processDataset("not JSON").status).toBe("invalid")
  })
  it("isolates malformed rows and missing fields while retaining the valid account", () => {
    const r = run(null, {}, { form: "Director joined" }, a, { ...loan, form: "Something new" })
    expect(r.summary.latestProfit).toBe(-6000)
    expect(r.financials[0].selected).toEqual([{ index: 3, filingId: "a" }])
    expect(r.timeline.some((e) => e.kind === "unknown")).toBe(true)
    expect(r.issues.some((i) => i.explanation.includes("name"))).toBe(true)
  })
  it("preserves long text and nested unknown properties in the source", () => {
    const company = "ABC ".repeat(25000) + "Ltd",
      description = "XYZ".repeat(50000)
    const d = decode(
      JSON.stringify({
        company,
        custom: { notes: [1] },
        filings: [{ ...a, description, custom: [{ x: 1 }] }],
      }),
      true,
    )
    expect(d.result.report?.summary.company).toBe(company)
    expect(d.raw[0]).toMatchObject({ description, custom: [{ x: 1 }] })
    expect(d.result.report?.issues.filter((i) => i.category === "schema")).toHaveLength(2)
  })
  it("processes thousands of distinct events, retaining order and all unique source indices", () => {
    const rows = Array.from({ length: 5000 }, (_, i) => ({
      ...loan,
      id: "L" + i,
      amount_inr: i + 1,
    }))
    const r = run(...rows)
    expect(r.timeline).toHaveLength(5000)
    expect(new Set(r.timeline.map((e) => e.sources[0].index)).size).toBe(5000)
    expect(r.timeline[4999].sources[0].filingId).toBe("L4999")
    expect(r.issues).toEqual([])
  })
})

it("locks FileSure amounts in paise and the complete finding inventory independently of Markdown", () => {
  const r = run(...sample.filings)
  expect(r.financials.map((y) => [y.fy, y.revenue, y.profit])).toEqual([
    [2016, 184000000, -31000000],
    [2017, 964000000, 41000000],
    [2018, 2147000000, 182000000],
    [2019, 1983000000, -226000000],
    [2020, null, null],
    [2021, 4129000000, 298000000],
    [2022, 6380000000, 540000000],
    [2023, 89100000, 7700000],
    [2024, 11246000000, 1023000000],
  ])
  expect(r.issues.map((i) => i.severity + "/" + i.category).sort()).toEqual([
    "info/date",
    "info/duplicate",
    "info/order",
    "info/order",
    "info/revision",
    "warning/coverage",
    "warning/coverage",
    "warning/loanChronology",
    "warning/movement",
    "warning/movement",
  ])
  expect(r.issues.filter((i) => i.category === "movement").map((i) => i.affectedFilingIds)).toEqual(
    [
      ["S1204", "S1239"],
      ["S1239", "S1266"],
    ],
  )
})
