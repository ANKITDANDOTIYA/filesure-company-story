import type { Unit } from "./types"

export function calendar(value: unknown): string | null {
  if (typeof value !== "string") return null
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const local = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value)
  if (!iso && !local) return null
  const [y, m, d] = iso ? iso.slice(1) : [local![3], local![2], local![1]]
  const leap = +y % 4 === 0 && (+y % 100 !== 0 || +y % 400 === 0)
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return +y && +d > 0 && +d <= days[+m - 1] ? y + "-" + m + "-" + d : null
}

export function period(value: unknown) {
  const match = typeof value === "string" && /^([1-9]\d{3})-(\d{2})$/.exec(value)
  return match && (+match[1] + 1) % 100 === +match[2] ? +match[1] : null
}

export const label = (year: number) => "FY " + year + "-" + String(year + 1).slice(-2)

// Shift decimal digits, including exponent notation, without floating-point multiplication.
export function paise(value: number, unit: Unit): number | null {
  if (!Number.isFinite(value)) return null
  const [decimal, exponent = "0"] = String(value).split("e")
  const places = decimal.split(".")[1]?.length ?? 0
  const shift = { rupees: 2, lakhs: 7, crores: 9 }[unit] + Number(exponent) - places
  if (shift < 0) return null
  const result = Number(BigInt(decimal.replace(".", "")) * 10n ** BigInt(shift))
  return Number.isSafeInteger(result) ? result : null
}
