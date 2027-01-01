# FileSure Company Story

A single-page, independent assessment project for the [FileSure fictional filings dataset](https://careers.filesure.in/public/data/filings.json). The first screen answers what the company reported most recently. The timeline and evidence viewer explain how it got there and which comparisons need checking.

[Open the live Company Story](https://filesure-company-story-tau-three.vercel.app)

## What to try

1. Compare reported revenue and profit with the five short business insights. Each insight opens its original rows.
2. Switch **Charts** to **Table** to see exact rupee amounts. FY 2020–21 stays blank. The next year has no year-over-year growth rate.
3. Open FY 2021–22 in the timeline to compare the original and revised financial results. Open the loan finding to see why the balance is unknown.
4. Choose **Open JSON** to inspect another dataset. A nonempty JSON file up to 2 MiB and 10,000 rows is processed in this browser. Reset restores the sample.

## Technology stack

| Layer | Technology | Purpose |
|---|---|---|
| Application | Next.js App Router, React, TypeScript | Pre-render the sample report and provide interactive controls |
| Styling | Tailwind CSS, local Card primitive, Lucide React | Responsive layout and accessible controls |
| Charts | Recharts | Revenue and profit/loss visualizations with a table alternative |
| Data | Zod and pure TypeScript | Validate, reconcile and explain filings deterministically |
| Verification | Vitest, ESLint, TypeScript, Playwright | Unit, regression, static and browser checks |
| Hosting | Vercel | Public production deployment |

## Architecture and project flow

The server reads the bundled JSON during the build and generates the initial report. Opening a local JSON file runs the same processing code in the browser. Uploaded files stay in the browser.

### Application architecture

The initial report is pre-rendered by Next.js. The upload control runs the same domain logic locally, and both paths produce the same report model.

```mermaid
flowchart TD
  A["Bundled filings JSON"] --> B["Next.js server page"]
  B --> C["Pure TypeScript pipeline"]
  D["Local JSON upload"] --> C
  C --> E["Report view model"]
  E --> F["React report"]
  F --> G["Charts and financial table"]
  F --> H["Timeline and source evidence"]
  F --> I["Insights and quality findings"]
```

### Filing-processing flow

Validation isolates malformed rows. Reconciliation retains source references so readers can inspect the basis of a figure or warning.

```mermaid
flowchart TD
  A["Unknown JSON"] --> B["Zod validation"]
  B -->|Invalid dataset| X["Error state"]
  B -->|Usable records| C["Normalize dates and units"]
  C --> D["Resolve duplicates and revisions"]
  D --> E["Aggregate financial years"]
  E --> F["Detect quality and chronology issues"]
  F --> G["Generate evidence-linked story"]
  G --> H["Report view model"]
```

1. **Validate** the dataset and each filing independently. Preserve usable records when a row fails.
2. **Normalize** supported dates and currency units, retaining source values and row references.
3. **Resolve** equivalent duplicates and explicit revisions. Flag conflicting records and withhold disputed figures.
4. **Aggregate** financial years and calculate margins and adjacent-year growth where valid.
5. **Review** chronology, missing periods and unusual reported movements. Findings link to original records.
6. **Present** the company summary, insights, charts, timeline and data-quality findings.

| Folder | Responsibility |
|---|---|
| `src/domain/` | Pure validation, reconciliation, calculations, findings and story generation |
| `src/presentation/` | Decode input and prepare the report view model |
| `src/components/` | Report, charts, history, evidence and upload controls |
| `src/app/` | Next.js page, layout and styles |
| `data/` | Original fictional dataset |
| `tests/` | Unit, regression and browser checks |
| `docs/` | Audit, architecture, AI steering and QA records |

## Local setup

Use Node.js 24 and npm. No API keys, database or environment variables are required.

~~~sh
npm ci
npm run dev
~~~

Visit [localhost:3000](http://localhost:3000). For production, run npm run build followed by npm start. The prebuild and predev hooks copy the public sample from data/filings.json into public/filings.json. Do not put confidential data in either path.

## How it works

Next.js App Router generates the sample report at build time. The same pure TypeScript function, processDataset(input), powers local uploads. Zod checks each row independently. The pipeline normalizes dates and currency, resolves duplicates and revisions, builds a continuous series, flags unusual records and constructs evidence-linked sentences. React handles presentation. Tailwind CSS, a locally adapted Card primitive, Lucide and Recharts provide the interface.

- **Currency** · Convert rupees, lakhs and crores to integer paise. Preserve losses and real zeroes. Unsupported values remain unavailable.
- **Evidence** · Keep original row positions as well as filing IDs. Count equivalent duplicates once. Prefer a valid, clearly later explicit revision. Withhold disputed figures.
- **Coverage** · 19 records, 18 distinct IDs and 8 selected statements across 9 financial years. No interpolation across a gap.
- **Review** · The sample has five informational findings and five warnings. A revenue decline over 90% or rise over 1,000% prompts verification. The report retains the declared unit. These are review heuristics.

## Verification

~~~sh
npm test -- --no-color
npm run lint
npm run typecheck
npm run build
~~~

The release review ran 112 Vitest tests across six files. ESLint and strict TypeScript checks passed. To repeat browser checks, start the built application with npm start -- -p 3291. In a second terminal run npm run test:browser with Chrome installed. REPORT_URL can point the same test at a public deployment. The test checks charts, keyboard controls, local JSON inputs and responsive widths from 320 to 1440 pixels.

## Limits

This is a historical account of supplied documents. It cannot verify compliance, infer why sales changed, determine debt outstanding or recover missing records. Dates indicate when documents were filed. The sample is static and refreshes on rebuild. Browser checks do not certify screen-reader support. See the QA report for exact results and limitations.

## Review materials

- [Architecture and trade-offs](docs/ARCHITECTURE.md)
- [Data audit and independently computed figures](docs/DATA_AUDIT.md)
- [AI decisions and corrections](docs/AI_STEERING.md)
- [Project conversation record](docs/AI_CHAT_HISTORY.md)
- [QA report and regression evidence](docs/QA_REPORT.md)
- [Walkthrough guide](docs/VIDEO_GUIDE.md)
