import { expect, it } from "vitest"
import { processDataset } from "../../src/domain/process"

it("retains agreeing counts from distinct annual returns for one year, with both sources", () => {
  const ret = { form: "Annual return", financial_year: "2020-21", shareholders: 7 }
  const r = processDataset({
    company: "A",
    filings: [
      { ...ret, id: "1", filed: "2021-08-10" },
      { ...ret, id: "2", filed: "2021-09-10" },
    ],
  }).report!
  expect(r.summary.lastShareholders?.value).toEqual({ fy: 2020, count: 7 })
  expect(r.summary.lastShareholders?.sources.map((s) => s.index)).toEqual([0, 1])
  expect(r.issues.some((i) => i.category === "periodConflict")).toBe(false)
})

it("cannot use a revision from before the period closed to settle disputed figures", () => {
  const a = {
    id: "1",
    form: "Accounts",
    financial_year: "2020-21",
    unit: "rupees",
    revenue: 900,
    profit: 10,
    filed: "2020-04-01",
  }
  const r = processDataset({
    company: "A",
    filings: [a, { ...a, id: "2", profit: 99, note: "Revised", filed: "2020-05-01" }],
  }).report!
  expect(r.financials[0]).toMatchObject({ state: "unresolved", profit: null })
  expect(r.issues.filter((i) => i.category === "order")).toHaveLength(2)
})

it("identical repeated malformed fields cannot be treated as proof of valid figures", () => {
  const a = {
    id: "x",
    form: "Accounts",
    filed: "2022-09-09",
    financial_year: "2021-22",
    unit: "rupees",
    revenue: "oops",
    profit: 10,
  }
  const r = processDataset({ company: "A", filings: [a, { ...a, revenue: "another" }] }).report!
  expect(r.financials[0].state).toBe("unresolved")
  expect(r.issues.some((i) => i.category === "idConflict")).toBe(true)
})
