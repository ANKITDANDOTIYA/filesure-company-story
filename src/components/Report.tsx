import {
  CalendarDays,
  ChartNoAxesCombined,
  Coins,
  Percent,
  CalendarCheck,
  TriangleAlert,
  ChevronRight,
  Clock3,
  Files,
  Building2,
  CheckCircle2,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { ProcessingResult, CompanyStoryViewModel, DataQualityIssue } from "../domain/types"
import { present, money, pct, date, fy, type Insight } from "../presentation/model"
import { Records, Browse, FilingDetails } from "./Evidence"
import { Card } from "./ui/card"
import { Performance } from "./Charts"
import { CompanyTimeline, IssueList } from "./History"

type Model = ReturnType<typeof present>
export function EmptyState() {
  return (
    <Card className="state">
      <Files />
      <h1>No filings available</h1>
      <p>This dataset has an empty filings list. Open another JSON file or reset to the sample.</p>
    </Card>
  )
}
export function InvalidDataState({ reason }: { reason: string }) {
  return (
    <Card className="state">
      <TriangleAlert />
      <h1>Unable to build this report</h1>
      <p>{reason}</p>
      <p>Use a JSON object with a company name and an array called filings.</p>
    </Card>
  )
}

export function CompanyHeader({ r, m }: { r: CompanyStoryViewModel; m: Model }) {
  const s = r.summary
  return (
    <section className="hero" id="overview">
      <div className="row">
        <span className="eyebrow">
          <Building2 />
          Company overview
        </span>
        {m.warnings.length > 0 ? (
          <a
            className="warn chip"
            href="#quality"
            aria-label={m.warnings.length + " to review. See data quality findings"}
          >
            <TriangleAlert />
            {m.warnings.length} to review
            <ChevronRight />
          </a>
        ) : (
          <span className="chip">
            <CheckCircle2 />
            No open findings
          </span>
        )}
      </div>
      <h1>{s.company || "Company name unavailable"}</h1>
      <div className="meta">
        {s.incorporationFiled && (
          <span>
            <CalendarDays />
            Formation recorded {date(s.incorporationFiled.value)}
          </span>
        )}
        {s.latestAccountsFY && (
          <span>
            <CalendarCheck />
            Latest accounts {fy(s.latestAccountsFY)}
          </span>
        )}
        {s.latestFiled && (
          <span>
            <Clock3 />
            Last filing {date(s.latestFiled.value)}
          </span>
        )}
      </div>
      <CompanySummary m={m} r={r} />
    </section>
  )
}
export function CompanySummary({ m, r }: { m: Model; r: CompanyStoryViewModel }) {
  const first = r.summary.firstReportedProfitFY
  return (
    <p className="intro">
      FY means financial year (April to March). {m.summary}{" "}
      {first && "The first profit in these records was in " + fy(first) + "."}{" "}
      {m.last?.warning && <a href="#quality">Check the figures before comparing years.</a>}
    </p>
  )
}
export function FinancialMetricCard({
  icon: Icon,
  title,
  value,
  hint,
  negative = false,
}: {
  icon: LucideIcon
  title: string
  value: string
  hint: string
  negative?: boolean
}) {
  return (
    <Card className="metric">
      <div className="row">
        {title}
        <Icon />
      </div>
      <strong className={negative ? "loss" : ""}>{value}</strong>
      <small>{hint}</small>
    </Card>
  )
}
function Snapshot({ m, r }: { m: Model; r: CompanyStoryViewModel }) {
  const s = r.summary
  const hint = m.last ? fy(m.last.fy) : "No period available"
  const loss = s.latestProfit !== null && s.latestProfit < 0
  return (
    <section className="metrics" aria-label="Financial snapshot">
      <FinancialMetricCard
        icon={Coins}
        title="Reported revenue"
        value={money(s.latestRevenue, true)}
        hint={hint}
      />
      <FinancialMetricCard
        icon={ChartNoAxesCombined}
        title={loss ? "Reported loss" : "Reported profit"}
        value={money(s.latestProfit, true)}
        hint={hint}
        negative={loss}
      />
      <FinancialMetricCard
        icon={Percent}
        title="Profit margin"
        value={pct(m.last?.marginPct ?? null)}
        hint={hint + " · Profit as a share of revenue"}
        negative={(m.last?.marginPct ?? 0) < 0}
      />
      <FinancialMetricCard
        icon={CalendarCheck}
        title="Profitable years"
        value={m.known ? s.profitableYears.length + " of " + m.known : "Unavailable"}
        hint="Years with a known result"
      />
    </section>
  )
}
export function BusinessInsights({ items }: { items: Insight[] }) {
  return (
    <Card className="insights panel">
      <h2>
        <Clock3 />
        Company in 60 seconds
      </h2>
      {items.length ? (
        <ol>
          {items.map((item, i) => (
            <li key={i}>
              <span className="number">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3>{item.title}</h3>
                <small className={item.kind === "Check figures" ? "amber" : ""}>{item.kind}</small>
                <p>{item.value}</p>
                <FilingDetails sources={item.sources} label="Evidence" />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p>Too few verified details for a summary. See the available events below.</p>
      )}
    </Card>
  )
}
export function DataQualitySummary({ issues }: { issues: readonly DataQualityIssue[] }) {
  const pending = issues.filter((i) => i.severity !== "info")
  return (
    <section id="quality" className="block-section">
      <div className="row">
        <h2>Data quality</h2>
        <small>
          {pending.length} to review · {issues.length - pending.length} handled
        </small>
      </div>
      <p>
        These checks point to gaps or unusual figures. A missing document here does not tell us
        whether the company filed it.
      </p>
      {issues.length ? <IssueList issues={issues} /> : <p>No issues detected by these checks.</p>}
    </section>
  )
}
export function Report({ result, raw }: { result: ProcessingResult; raw: unknown[] }) {
  const r = result.report
  if (!r)
    return result.status === "empty" ? (
      <EmptyState />
    ) : (
      <InvalidDataState reason={result.issues[0]?.explanation ?? "No usable records."} />
    )
  const m = present(r)
  return (
    <Records raw={raw}>
      <CompanyHeader r={r} m={m} />
      <Snapshot r={r} m={m} />
      <nav aria-label="Report sections">
        {[
          ["overview", "Overview"],
          ["financials", "Financials"],
          ["timeline", "Timeline"],
          ["quality", "Data quality"],
          ["records", "Filings"],
        ].map(([id, t]) => (
          <a href={"#" + id} key={id}>
            {t}
          </a>
        ))}
      </nav>
      <div className="feature" id="financials">
        <BusinessInsights items={m.insights} />
        <Performance years={m.years} />
      </div>
      <CompanyTimeline chapters={m.chapters} />
      <DataQualitySummary issues={r.issues} />
      <section className="block-section" id="records">
        <h2>Original records and how to read the figures</h2>
        <Browse count={r.rawCount} />
        <details>
          <summary>How this report was prepared</summary>
          <p>
            The timeline highlights revenue changes of 25% or more. This is a reading aid, not a
            risk rating. Amounts use Indian rupees. One lakh is ₹1,00,000 and one crore is
            ₹1,00,00,000. Margins divide profit by positive revenue. Yearly changes require adjacent
            statements and positive revenue in the earlier year. Declines over 90% or rises over
            1,000% trigger review for revenue or comparable profit. These are screening thresholds.
          </p>
          <p>
            Equivalent filings with the same ID count once. A clear later revision takes precedence.
            Disputed figures remain unavailable. Financial years end in March. Dates refer to
            filings, not necessarily the effective dates of events.
          </p>
          {r.summary.sourceNote && <p>Source note · {r.summary.sourceNote}</p>}
        </details>
      </section>
    </Records>
  )
}
