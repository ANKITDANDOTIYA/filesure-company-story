# Company Story architecture

The App Router statically renders the fictional sample. A local upload follows the same financial rules in the browser. No upload endpoint, database, background service, external model or runtime API key is needed.

## Implementation map

| Path | Responsibility |
|---|---|
| data/filings.json | Read-only sample. npm copies it to public/filings.json before builds and development. |
| src/app/page.tsx | Server-side file access and error state |
| src/presentation/model.ts | JSON decoding, upload limits, chapter grouping and presentation selection |
| src/domain/types.ts | Raw contracts, discriminated unions, issue references and result states |
| src/domain/validate.ts and normalize.ts | Zod validation and per-field conversion |
| src/domain/resolve.ts | ID grouping, conflict quarantine and explicit revision selection |
| src/domain/financials.ts | Continuous annual series, growth, margins and missing periods |
| src/domain/issues.ts and anomalies.ts | Issue identity, evidence and cross-record checks |
| src/domain/story.ts, owner.ts and format.ts | Dated events, summary, evidence-linked prose and Indian number formatting |
| src/domain/process.ts | Pure entry point and orchestration |
| src/components/Report.tsx | Overview, indicators, story and methodology |
| src/components/Workspace.tsx | Upload, reset and local error messages |
| src/components/Charts.tsx, History.tsx and Evidence.tsx | Recharts, table mode, timeline, findings and original-row dialog |
| src/components/ui/card.tsx | Local Card primitive |
| tests/ | Six Vitest files and an independent Playwright browser script |

## Data flow

```mermaid
flowchart TD
  A["Raw JSON snapshot"] --> B["Server read and parse"]
  subgraph Core["Pure TypeScript"]
    C["Runtime validation"] --> D["Normalization"]
    D --> E["Duplicate resolution"]
    E --> F["Revision resolution"]
    F --> G["Financial aggregation"]
    G --> H["Anomaly detection"]
    H --> I["Story generation"]
    I --> J["UI view model"]
  end
  B --> C
  B -->|Read or syntax failure| K["Error state"]
  C -->|Invalid envelope| K
  J --> L["Report components"]
  L --> M["Charts, table and evidence controls"]
```

Each stage forwards evidence and issues alongside its output. Validation and reconciliation report problems immediately. Anomaly detection adds cross-record findings after financial selection. It also reads the normalized event stream and source order so sorting cannot conceal chronology problems.


## Contract and failure behavior

The actual declarations live in [types.ts](../src/domain/types.ts). The server catches file and syntax errors. The upload control catches syntax errors and preserves the current report. For parsed values, processDataset returns invalid for a bad envelope or entirely unclassifiable data, empty for an empty array, partial for a usable report with unresolved issues and ok otherwise. One malformed row cannot discard valid neighbours.

## Financial decisions

1. Validate the envelope and isolate failures per row. Missing numbers remain null. Parse ISO or day-first dates strictly and validate consecutive FY labels.
2. Convert money to safe integer paise using decimal digits. Reject excess precision. There is no way to recover precision already lost during JSON decoding.
3. Reconcile repeated IDs after normalization. Retained unknown metadata requires exact serialized agreement. Different IDs with indistinguishable financial content remain disputed. Keep original row positions for every decision.
4. Group accounts by period. Among competing versions, prefer one complete explicit revision with an ID and a filing date after all originals and on or after year-end. Otherwise withhold disputed values. Never combine fields across versions.
5. Compare adjacent available periods with positive bases. Keep chart gaps. Negative profit is a loss. Zero is a valid value. Do not carry forward missing figures.
6. Use lender and amount only for chronology review. A repayment is insufficient to determine the amount owed. Test shareholder count agreement within each period.
7. Build evidence-linked prose. The 25% revenue threshold selects events for storytelling. It does not classify them as anomalies. The [audit](DATA_AUDIT.md) explains the separate review thresholds.

## Cost and boundaries

For input size B, n records, y years and k output references and text, the expected processing cost is O(B + n log n + y + k) with typical map operations. Timeline sorting dominates for ordinary bounded records. Storage is O(B + n + y + k). Both input and output are held in memory. Incremental rendering reduces DOM size, not the cost of parsing. Charts and tables show at most ten years at once, starting with the most recent page.

## Implemented domain interface

Import processDataset from src/domain/process.ts. Pass parsed JSON and an optional configuration object. For example, processDataset(data, { declinePct: 85, increasePct: 500 }) flags declines greater than 85% and increases greater than 500%. Defaults are 90 and 1000 percentage points of relative change respectively. Limits are exclusive. The decline threshold must be between 0 and 100 inclusive, and the increase threshold must be finite and nonnegative. Invalid settings return invalid. Both revenue and nonnegative profit are checked against positive prior values in adjacent years. A threshold crossing is a review heuristic only. Sign changes in profit use the absolute change instead of a percentage. Years are keyed by their starting year.

Financial fields, including latestRevenue, latestProfit and profitChange, store integer paise. Divide by 100 for INR. Percentages are unrounded percent values. Report history retains original account numbers and units, normalized values and row references. Use the unchanged input to resolve all other raw details. Keep history server-side when composing client props. Latest figures are null when the newest period is disputed. Profitable and loss-making year lists exclude zero and unavailable profit. Matching separate IDs are withheld for review because two genuine transactions can share identical details.

The implemented issue IDs use category and deterministic issue sequence within one run. They are unique within a report, but should not be persisted across reordered snapshots. Use the source index and snapshot hash to retrieve original evidence. Validation and normalization run per row to preserve partial fields. The pure entry point accepts parsed values only. File reading and JSON syntax handling remain for server integration.

Run npm ci, npm run typecheck and npm test with Node 24. Tests read the financial table from DATA_AUDIT.md directly. Keep its column order stable or update the test reader when changing the table format.
## Responsive frontend

Use Node 24 and npm. Run npm ci, then npm run dev to open the development report. Production uses npm run build followed by npm start. The predev and prebuild hooks copy data/filings.json to public/filings.json for the sample download. Never put private uploads there.

The App Router page reads the bundled file during static rendering. The presentation adapter in src/presentation/model.ts formats the existing domain results and groups timeline events. The server renders the default header, metrics and business highlights. Client components handle chart/table mode, interactive disclosures, dialog focus and local upload state. The upload path reuses the report components and the same processDataset function. Raw sample rows are available to the browser for the in-page evidence viewer. The sample is public and fictional.

Open JSON accepts a nonempty .json file of up to 2 MiB (2,097,152 bytes), with at most 10,000 filings. Parsing and processing run locally in browser memory. Reset or reload to discard the alternate report. A malformed file leaves the displayed report in place. A syntactically valid but unusable dataset shows a structured invalid or empty state. The public download is always the bundled sample. Large datasets are limited to ten periods per chart view. Timeline chapters, chapter events and issue lists use incremental rendering. The evidence dialog shows one raw row at a time.

For verification run npm run lint, npm run typecheck, npm test and npm run build. Start npm start -- -p 3291, then run npm run test:browser in another terminal. The Playwright smoke test uses installed Chrome by default. Set BROWSER_CHANNEL or REPORT_URL to override the browser or server. Screenshots are written under work/. Browser smoke tests complement manual accessibility review and do not certify WCAG conformance.
