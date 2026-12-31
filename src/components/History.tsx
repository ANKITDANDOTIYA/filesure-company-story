"use client"
import { useState } from "react"
import { CheckCircle2, TriangleAlert, ChevronDown } from "lucide-react"
import type { DataQualityIssue } from "../domain/types"
import { date, fy, money, why, type Chapter } from "../presentation/model"
import { FilingDetails } from "./Evidence"
import { Card } from "./ui/card"

function More({ total, shown, add }: { total: number; shown: number; add: () => void }) {
  return total > shown ? (
    <button className="btn" onClick={add}>
      Show more ({total - shown} remaining)
    </button>
  ) : null
}
export function TimelineYear({ chapter: c }: { chapter: Chapter }) {
  const [count, set] = useState(8)
  const a = c.account
  return (
    <details className="year">
      <summary>
        <b>{c.year === null ? "Undated" : fy(c.year)}</b>
        <span>
          {c.notes.length > 0 && (
            <strong className="block">{c.notes.map((n) => n.title).join(" · ")}</strong>
          )}
          {a?.state === "missing"
            ? "Accounts unavailable"
            : a?.state === "unresolved"
              ? "Conflicting accounts"
              : a
                ? "Revenue " +
                  money(a.revenue, true) +
                  " · " +
                  (a.profit !== null && a.profit < 0 ? "Loss " : "Profit ") +
                  money(a.profit, true)
                : c.events[0]?.title}
        </span>
        {a?.state === "revised" && <small className="chip">Revised</small>}
        {a?.warning && <small className="warn chip">Review</small>}
        <ChevronDown />
      </summary>
      <div className="events">
        {c.notes.map((note) => (
          <article key={note.title}>
            <div>
              <h3>{note.title}</h3>
              <small>{note.kind}</small>
              <p>{note.value}</p>
            </div>
            <FilingDetails
              sources={note.sources}
              label={note.kind === "Missing records" ? "Surrounding records" : "Evidence"}
            />
          </article>
        ))}
        {a?.state === "unresolved" && (
          <FilingDetails sources={a.alternatives} label="Inspect competing records" />
        )}
        {a?.state === "missing" && !c.notes.length && (
          <p>No accounts for this year appear in the source.</p>
        )}
        {c.events.slice(0, count).map((e) => (
          <article key={e.id}>
            <div>
              <h3>{e.title}</h3>
              <p>
                {e.detail}{" "}
                {e.kind === "accounts" &&
                a?.state === "revised" &&
                a.alternatives.some((s) => s.index === e.sources[0].index)
                  ? " · Replaced by the later update"
                  : ""}
              </p>
              <small>{e.filed ? "Filed " + date(e.filed) : "Filing date unavailable"}</small>
            </div>
            <FilingDetails sources={e.sources} label={e.sources[0].filingId ?? "Source"} />
          </article>
        ))}
        <More total={c.events.length} shown={count} add={() => set(count + 10)} />
      </div>
    </details>
  )
}
export function CompanyTimeline({ chapters }: { chapters: Chapter[] }) {
  const [count, set] = useState(10)
  return (
    <section className="block-section" id="timeline">
      <h2>Company timeline</h2>
      <p>
        Results and shareholder counts appear under the year they cover. Other events appear under
        the year they were filed. A filing date may differ from the date of the event.
      </p>
      <Card className="years">
        {chapters.slice(0, count).map((c) => (
          <TimelineYear chapter={c} key={String(c.year)} />
        ))}
        {!chapters.length && <p>No dated or classified events to display.</p>}
      </Card>
      <More total={chapters.length} shown={count} add={() => set(count + 10)} />
    </section>
  )
}
export function DataQualityIssueCard({ issue: i }: { issue: DataQualityIssue }) {
  const info = i.severity === "info"
  return (
    <details className="issue">
      <summary>
        {info ? <CheckCircle2 /> : <TriangleAlert className="amber" />}
        <span>
          <small>{info ? "Handled" : "Review"}</small>
          {i.explanation}
        </span>
        <ChevronDown />
      </summary>
      <div>
        <h3>Why it matters</h3>
        <p>{why[i.category]}</p>
        <h3>How it was handled</h3>
        <p>{i.handling.reason}</p>
        {i.sources.length ? (
          <FilingDetails
            sources={i.sources}
            label={
              "Inspect " +
              i.sources.length +
              " source " +
              (i.sources.length === 1 ? "record" : "records") +
              (i.affectedFilingIds.length ? " · " + i.affectedFilingIds.slice(0, 4).join(", ") : "")
            }
          />
        ) : (
          <small>No matching source row</small>
        )}
      </div>
    </details>
  )
}
export function IssueList({ issues }: { issues: readonly DataQualityIssue[] }) {
  const [count, set] = useState(5)
  const ordered = [...issues].sort(
    (a, b) => Number(a.severity === "info") - Number(b.severity === "info"),
  )
  return (
    <>
      <Card className="issues">
        {ordered.slice(0, count).map((i) => (
          <DataQualityIssueCard key={i.id} issue={i} />
        ))}
      </Card>
      <More total={issues.length} shown={count} add={() => set(count + 10)} />
    </>
  )
}
