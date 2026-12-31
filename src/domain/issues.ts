import type { Category, DataQualityIssue, Source } from "./types"

export class Issues {
  readonly items: DataQualityIssue[] = []
  readonly byRow = new Map<number, string[]>()

  add(
    category: Category,
    explanation: string,
    sources: readonly Source[] = [],
    action: DataQualityIssue["handling"]["action"] = "retain",
    reason = "Retain the evidence for review.",
    severity: DataQualityIssue["severity"] = "warning",
    originalValues?: DataQualityIssue["originalValues"],
  ) {
    const id = category + "-" + (this.items.length + 1)
    const affectedFilingIds = [...new Set(sources.flatMap((s) => (s.filingId ? [s.filingId] : [])))]
    this.items.push({
      id,
      category,
      explanation,
      sources,
      affectedFilingIds,
      originalValues,
      handling: { action, reason },
      severity,
      status: severity === "info" ? "resolved" : severity === "error" ? "open" : "needsReview",
    })
    for (const s of sources) {
      const ids = this.byRow.get(s.index) ?? []
      ids.push(id)
      this.byRow.set(s.index, ids)
    }
    return id
  }

  links(sources: readonly Source[]) {
    return [...new Set(sources.flatMap((s) => this.byRow.get(s.index) ?? []))]
  }
}
