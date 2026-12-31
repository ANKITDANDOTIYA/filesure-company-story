import { expect, it } from "vitest"
import dataset from "../data/filings.json"
import { present, decode, money, pct, maxRows } from "../src/presentation/model"
it("preserves exact INR and identifies losses and unavailable metrics", () => {
  expect(money(11246000000)).toBe("₹11,24,60,000")
  expect(money(-100)).toBe("−₹1")
  expect(money(null)).toBe("Unavailable")
  expect(pct(null)).toBe("—")
})
it("retains evidence and groups April–March events separately from filed dates", () => {
  const { result } = decode(JSON.stringify(dataset))
  const model = present(result.report!)
  expect(model.insights.length).toBe(5)
  expect(model.insights.every((i) => i.sources.length > 0)).toBe(true)
  const gap = model.chapters.find((c) => c.year === 2020)!
  expect(gap.account?.state).toBe("missing")
  expect(gap.events.map((e) => e.kind)).toEqual(["directorLeft", "directorJoined"])
  expect(model.years.find((y) => y.fy === 2019)?.filed).toBe("2021-01-12")
  expect(model.warnings).toHaveLength(5)
})
it("bounds uploaded rows and handles empty or invalid datasets", () => {
  expect(() => decode(JSON.stringify({ filings: Array(maxRows + 1).fill(null) }), true)).toThrow(
    "10,000",
  )
  expect(decode('{"filings":[]}').result.status).toBe("empty")
  expect(decode('{"other":[]}').result.status).toBe("invalid")
  expect(() => decode("{", true)).toThrow()
})
it("does not imply profitability with no statements", () => {
  const { result } = decode(
    JSON.stringify({
      company: "A",
      filings: [
        {
          id: "1",
          form: "Director joined",
          name: "Test",
          filed: "2019-03-01",
          financial_year: null,
        },
      ],
    }),
  )
  const page = present(result.report!)
  expect(page.known).toBe(0)
  expect(page.chapters[0].year).toBe(2018)
  expect(page.last).toBeUndefined()
})
