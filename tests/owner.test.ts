import { expect, it } from "vitest"
import data from "../data/filings.json"
import { processDataset } from "../src/domain/process"

const report = processDataset(data).report!
const notes = report.summary.narrative

it("maps every owner insight to the exact source rows in the audit", () => {
  const rows = [
    [1, 2],
    [2, 4],
    [6],
    [4, 7, 8],
    [15, 9],
    [11, 12],
    [10, 14, 13],
    [13, 14],
    [14, 16],
    [16, 18],
    [18, 19],
    [19, 18],
  ]
  expect(notes.map((n) => n.sources.map((s) => s.index + 1))).toEqual(rows)
  for (const item of [...notes, ...report.timeline, ...report.issues]) {
    for (const s of item.sources) expect(s.filingId).toBe(data.filings[s.index].id)
  }
  expect(notes.filter((n) => n.featured)).toHaveLength(5)
})
it("keeps facts, calculations, missing records and review flags distinct", () => {
  expect(notes[0]).toMatchObject({
    kind: "Reported",
    value: expect.stringContaining("₹1 lakh in initial capital"),
  })
  expect(notes[1]).toMatchObject({ kind: "Calculated", value: expect.stringContaining("423.91%") })
  expect(notes[2].value).toContain("15,000 shares")
  expect(notes[4].value).toContain("how much is still owed")
  expect(notes[5].value).toContain("the company reported that Arvind Rao")
  expect(notes[6].kind).toBe("Missing records")
  expect(notes[7].value).toContain("profit from ₹31.5 lakh to ₹29.8 lakh")
  expect(
    notes.slice(-3).every((n) => n.kind === "Check figures" && n.value.includes("Verify")),
  ).toBe(true)
})
it("does not imply a turnaround through a missing period or a legal breach", () => {
  const report = processDataset({ filings: [data.filings[1], data.filings[6]] }).report!
  expect(report.summary.narrative.some((n) => n.title === "From loss to profit")).toBe(false)
  expect(report.issues.some((i) => i.handling.reason.includes("do not establish"))).toBe(true)
  expect(report.timeline.some((e) => e.title === "Loan repaid")).toBe(false)
})
it("does not invent a registration for a lone repayment", () => {
  const r = processDataset({ filings: [data.filings[14]] }).report!
  expect(r.timeline[0].detail).toContain("remaining balance is unknown")
  expect(r.timeline[0].title).toBe("Repayment reported")
  expect(r.summary.narrative).toHaveLength(0)
})
it("keeps source-period facts independent of row order", () => {
  const reversed = processDataset({ ...data, filings: [...data.filings].reverse() }).report!
  expect(reversed.summary.narrative.map((n) => n.value)).toEqual(notes.map((n) => n.value))
})
