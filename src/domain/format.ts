import { label } from "./normalize"
export const fy = (n: number) => label(n).replace("-", "–")
export const date = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(iso + "T00:00:00Z"))
    : "Date unavailable"
const num = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 })
export function money(p: number | null, short = false) {
  if (p === null) return "Unavailable"
  const n = Math.abs(p) / 100
  const amount =
    short && n >= 1e7 ? num(n / 1e7) + " Cr" : short && n >= 1e5 ? num(n / 1e5) + " L" : num(n)
  return (p < 0 ? "−" : "") + "₹" + amount
}
export const pct = (n: number | null) =>
  n === null
    ? "—"
    : (n < 0 ? "−" : "") +
      Math.abs(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
      "%"

// Use full unit names for prose and never mask a small difference with rounding.
export function amount(p: number) {
  if (Math.abs(p) >= 1e9 && p % 1e7 === 0) return money(p, true).replace(" Cr", " crore")
  if (Math.abs(p) >= 1e7 && p % 1e5 === 0)
    return (p < 0 ? "−" : "") + "₹" + num(Math.abs(p) / 1e7) + " lakh"
  return money(p)
}
export function outcome(p: number) {
  return p < 0
    ? "a loss of " + amount(-p)
    : p > 0
      ? "a profit of " + amount(p)
      : "a break-even result"
}
