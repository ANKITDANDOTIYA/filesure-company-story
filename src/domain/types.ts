export type RawBase = {
  id: string
  filed: string
  financial_year: string | null
  [extra: string]: unknown
}
export type RawFiling = RawBase &
  (
    | { form: "Incorporation"; directors: string[]; capital_inr: number }
    | {
        form: "Accounts"
        financial_year: string
        unit: string
        revenue: number
        profit: number
        note?: string
      }
    | { form: "Annual return"; financial_year: string; shareholders: number }
    | { form: "Share allotment"; shares: number; raised_inr: number }
    | { form: "Loan registered" | "Loan repaid"; lender: string; amount_inr: number }
    | { form: "Director joined" | "Director left"; name: string }
  )
export interface RawDataset {
  company?: string
  note?: string
  filings: readonly unknown[]
  [extra: string]: unknown
}

export type Source = { index: number; filingId: string | null }
export type ISODate = string // validated YYYY-MM-DD, calendar only
export type FY = number // validated start year
export type Paise = number // checked safe integer
export type Unit = "rupees" | "lakhs" | "crores"
export type NormalizedFiling = {
  sources: readonly Source[]
  filed: ISODate | null
  fy: FY | null
} & (
  | { kind: "incorporation"; directors: string[] | null; capital: Paise | null }
  | {
      kind: "accounts"
      original: { unit: string | null; revenue: number | null; profit: number | null }
      unit: Unit | null
      revenue: Paise | null
      profit: Paise | null
      revised: boolean
    }
  | { kind: "return"; shareholders: number | null }
  | { kind: "allotment"; shares: number | null; raised: Paise | null }
  | { kind: "loanRegistered" | "loanRepaid"; lender: string | null; amount: Paise | null }
  | { kind: "directorJoined" | "directorLeft"; name: string | null }
  | { kind: "unknown"; originalForm: string | null }
)

export type Category =
  | "input"
  | "schema"
  | "date"
  | "unit"
  | "duplicate"
  | "idConflict"
  | "revision"
  | "periodConflict"
  | "coverage"
  | "order"
  | "loanChronology"
  | "movement"
  | "precision"
export interface DataQualityIssue {
  id: string
  category: Category
  severity: "info" | "warning" | "error"
  explanation: string
  affectedFilingIds: readonly string[]
  sources: readonly Source[]
  originalValues?: readonly {
    pointer: string
    value: string | number | boolean | null
  }[]
  handling: { action: "normalize" | "merge" | "select" | "retain" | "exclude"; reason: string }
  status: "resolved" | "open" | "needsReview"
}
export interface FinancialYearRecord {
  fy: FY
  state: "reported" | "revised" | "missing" | "unresolved"
  selected: readonly Source[]
  alternatives: readonly Source[]
  filed: ISODate | null
  revenue: Paise | null
  profit: Paise | null
  marginPct: number | null
  revenueYoYPct: number | null
  profitChange: Paise | null
  issueIds: readonly string[]
}
export interface TimelineEvent {
  id: string
  kind: NormalizedFiling["kind"]
  filed: ISODate | null
  fy: FY | null
  title: string
  detail: string
  sources: readonly Source[]
  issueIds: readonly string[]
}
export type Fact<T> = { value: T; sources: readonly Source[]; issueIds: readonly string[] }
export interface OwnerInsight extends Fact<string> {
  title: string
  year: number | null
  kind: "Reported" | "Calculated" | "Check figures" | "Missing records"
  featured: boolean
}
export interface CompanySummary {
  company: string | null
  sourceNote: string | null
  incorporationFiled: Fact<ISODate> | null
  latestFiled: Fact<ISODate> | null
  latestAccountsFY: FY | null
  latestRevenue: Paise | null
  latestProfit: Paise | null
  profitableYears: FY[]
  lossMakingYears: FY[]
  firstReportedProfitFY: FY | null
  lastShareholders: Fact<{ fy: FY; count: number }> | null
  recordedEquityRaised: Fact<Paise> | null
  narrative: readonly OwnerInsight[]
}
export interface CompanyStoryViewModel {
  summary: CompanySummary
  financials: readonly FinancialYearRecord[]
  timeline: readonly TimelineEvent[]
  issues: readonly DataQualityIssue[]
  history: readonly NormalizedFiling[]
  rawCount: number
}
export type ProcessingResult =
  | { status: "ok" | "partial"; report: CompanyStoryViewModel }
  | { status: "empty" | "invalid"; report: null; issues: readonly DataQualityIssue[] }
