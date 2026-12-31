import type { NormalizedFiling as Filing, Source } from "./types"
import type { Issues } from "./issues"
import { label } from "./normalize"

export function group<T, K>(rows: readonly T[], key: (row: T) => K) {
  const groups = new Map<K, T[]>()
  for (const row of rows) {
    const k = key(row)
    const list = groups.get(k) ?? []
    list.push(row)
    groups.set(k, list)
  }
  return groups
}

export const sources = (rows: readonly Filing[]) => rows.flatMap((r) => r.sources)

export function resolveDuplicates(history: Filing[], raw: unknown[], issues: Issues) {
  const accepted: Filing[] = []
  const conflicts: Filing[] = []
  const unsafe = new Set<number>()
  const compareRaw = new Set<number>()
  for (const issue of issues.items) {
    if (issue.severity === "info") continue
    // Retained unknown fields require exact source agreement. Failed field
    // conversions must never compare equal simply because both became null.
    const target =
      issue.category === "schema" && issue.handling.action === "retain" ? compareRaw : unsafe
    for (const source of issue.sources) target.add(source.index)
  }
  // Never merge rows on the strength of a shared failed conversion.
  function signature(row: Filing) {
    const { sources, ...payload } = row
    const index = sources[0].index
    if (unsafe.has(index)) return "unchecked:" + index
    const original = raw[index] as Record<string, unknown>
    if (compareRaw.has(index)) {
      try {
        return "raw:" + JSON.stringify(original)
      } catch {
        // Deeply nested or non-JSON metadata cannot safely establish equivalence.
        return "unchecked:" + index
      }
    }
    const note = row.kind === "accounts" && row.revised ? "Revised" : original.note
    return JSON.stringify({ ...payload, original: undefined, unit: undefined, note })
  }
  for (const [id, rows] of group(history, (r) => r.sources[0].filingId)) {
    if (!id || rows.length === 1) {
      for (const row of rows) accepted.push(row)
    } else if (new Set(rows.map(signature)).size > 1) {
      issues.add(
        "idConflict",
        "Repeated ID with conflicting or unverifiable fields.",
        sources(rows),
        "exclude",
        "No authoritative record can be established.",
        "error",
      )
      for (const row of rows) conflicts.push(row)
    } else {
      const refs = sources(rows)
      issues.add(
        "duplicate",
        "Equivalent filings share an ID.",
        refs,
        "merge",
        "Count once and retain every source.",
        "info",
      )
      accepted.push({ ...rows[0], sources: refs })
    }
  }
  const unique: Filing[] = []
  for (const rows of group(accepted, signature).values()) {
    if (rows.length === 1) unique.push(rows[0])
    else {
      issues.add(
        "duplicate",
        "Matching details have different IDs.",
        sources(rows),
        "exclude",
        "Separate events are possible. Withhold disputed totals until reviewed.",
      )
      for (const row of rows) conflicts.push(row)
    }
  }
  return { unique, conflicts }
}

type Account = Extract<Filing, { kind: "accounts" }>
export interface Selection {
  chosen?: Account
  alternatives: Source[]
}

export function resolveRevisions(unique: Filing[], conflicts: Filing[], issues: Issues) {
  const result = new Map<number, Selection>()
  const blocked = new Set(conflicts)
  const accounts = unique
    .concat(conflicts)
    .filter((r): r is Account => r.kind === "accounts" && r.fy !== null)
  for (const [fy, rows] of group(accounts, (r) => r.fy!)) {
    const revisions = rows.filter((r) => r.revised)
    const revised = revisions[0]
    const validRevision =
      revisions.length === 1 &&
      revised.sources[0].filingId &&
      revised.filed &&
      revised.filed >= String(fy + 1) + "-03-31" &&
      revised.revenue !== null &&
      revised.profit !== null &&
      rows.every((r) => r === revised || (r.filed && r.filed < revised.filed!))
    const chosen = rows.some((r) => blocked.has(r))
      ? undefined
      : rows.length === 1
        ? rows[0]
        : validRevision
          ? revised
          : undefined
    const alternatives = sources(rows.filter((r) => r !== chosen))
    result.set(fy, { chosen, alternatives })
    if (!chosen)
      issues.add(
        "periodConflict",
        label(fy) + " has competing records. We cannot tell which figures to use.",
        sources(rows),
        "exclude",
        "Leave both figures unavailable until reviewed.",
        "error",
      )
    else if (chosen.revised)
      issues.add(
        "revision",
        label(fy) + " has explicitly revised accounts.",
        sources(rows),
        "select",
        rows.length > 1
          ? "Use the later revision and retain the original."
          : "Only the revision is available.",
        "info",
      )
  }
  return result
}
