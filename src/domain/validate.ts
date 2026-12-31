import { z } from "zod"
import { calendar, paise, period } from "./normalize"
import type { Issues } from "./issues"
import type { NormalizedFiling, Unit } from "./types"

export const envelope = z.object({ filings: z.array(z.unknown()) }).passthrough()
export const text = z.string().trim().min(1)
const row = z.record(z.string(), z.unknown())
const units = z.enum(["rupees", "lakhs", "crores"])
const count = z.number().int().nonnegative()
const fields: Record<string, string[]> = {
  Incorporation: ["capital_inr", "directors"],
  Accounts: ["unit", "revenue", "profit", "note"],
  "Annual return": ["shareholders"],
  "Share allotment": ["shares", "raised_inr"],
  "Loan registered": ["lender", "amount_inr"],
  "Loan repaid": ["lender", "amount_inr"],
  "Director joined": ["name"],
  "Director left": ["name"],
}

export function validateRow(
  value: unknown,
  index: number,
  issues: Issues,
): NormalizedFiling | null {
  const r = row.safeParse(value).data
  const id = text.safeParse(r?.id).data ?? null
  const sources = [{ index, filingId: id }]
  const form = text.safeParse(r?.form).data
  if (!r || !form) {
    issues.add(
      "schema",
      "Expected a filing object with a form.",
      sources,
      "exclude",
      "Cannot classify this row.",
      "error",
    )
    return null
  }
  function problem(
    key: string,
    message: string,
    category: "date" | "unit" | "schema" | "precision" = "schema",
  ) {
    const raw = r?.[key]
    const evidence =
      raw === null ||
      typeof raw === "string" ||
      typeof raw === "boolean" ||
      (typeof raw === "number" && Number.isFinite(raw))
        ? [{ pointer: "/filings/" + index + "/" + key, value: raw }]
        : []
    issues.add(
      category,
      message,
      sources,
      "exclude",
      "Leave the affected field unavailable.",
      "warning",
      evidence,
    )
  }
  function read<T>(key: string, schema: z.ZodType<T>): T | null {
    const result = schema.safeParse(r?.[key])
    if (result.success) return result.data
    problem(key, "Missing or invalid " + key + ".")
    return null
  }
  function money(key: string, unit: Unit | null = "rupees") {
    const schema =
      key === "amount_inr"
        ? z.number().positive()
        : key.endsWith("_inr")
          ? z.number().nonnegative()
          : z.number()
    const n = read(key, schema)
    if (n === null || !unit) return null
    const amount = paise(n, unit)
    if (amount === null) problem(key, "Cannot represent " + key + " safely in paise.", "precision")
    return amount
  }
  if (!id) problem("id", "Missing filing ID. Automatic ID matching is unavailable.")
  const filed = calendar(r.filed)
  if (!filed) problem("filed", "Missing or invalid calendar date.", "date")
  else if (filed !== r.filed)
    issues.add(
      "date",
      "Converted filing date to " + filed + ".",
      sources,
      "normalize",
      "Parsed day/month/year explicitly.",
      "info",
      [{ pointer: "/filings/" + index + "/filed", value: String(r.filed) }],
    )
  const fy = period(r.financial_year)
  if (fy === null && (form === "Accounts" || form === "Annual return" || r.financial_year !== null))
    problem("financial_year", "Missing or invalid financial year.")
  const base = { sources, filed, fy }
  if (!Object.hasOwn(fields, form)) {
    issues.add("schema", "Unrecognized filing type: " + form, sources)
    return { ...base, kind: "unknown", originalForm: form }
  }
  const keys = ["form", "id", "filed", "financial_year", ...fields[form]]
  const extras = Object.keys(r).filter((key) => !keys.includes(key))
  if (extras.length) issues.add("schema", "Unexpected fields: " + extras.join(", "), sources)
  switch (form) {
    case "Accounts": {
      const unit =
        units.safeParse(typeof r.unit === "string" ? r.unit.trim().toLowerCase() : r.unit).data ??
        null
      if (!unit) problem("unit", "Unsupported or missing currency unit.", "unit")
      const note = r.note === undefined ? null : read("note", text)
      const original = {
        unit: typeof r.unit === "string" ? r.unit : null,
        revenue: z.number().safeParse(r.revenue).data ?? null,
        profit: z.number().safeParse(r.profit).data ?? null,
      }
      return {
        ...base,
        kind: "accounts",
        original,
        unit,
        revenue: money("revenue", unit),
        profit: money("profit", unit),
        revised: note?.toLowerCase() === "revised",
      }
    }
    case "Incorporation":
      return {
        ...base,
        kind: "incorporation",
        capital: money("capital_inr"),
        directors: read("directors", z.array(text)),
      }
    case "Annual return":
      return { ...base, kind: "return", shareholders: read("shareholders", count) }
    case "Share allotment":
      return {
        ...base,
        kind: "allotment",
        shares: read("shares", count.positive()),
        raised: money("raised_inr"),
      }
    case "Loan registered":
    case "Loan repaid":
      return {
        ...base,
        kind: form === "Loan registered" ? "loanRegistered" : "loanRepaid",
        amount: money("amount_inr"),
        lender: read("lender", text),
      }
    default:
      return {
        ...base,
        kind: form === "Director joined" ? "directorJoined" : "directorLeft",
        name: read("name", text),
      }
  }
}
