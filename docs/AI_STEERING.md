# AI steering log

## 31 December 2026 | Planning and audit

- The user requested phased approval, deterministic financial calculations, a preserved source and no application code during audit. The initial plan overcounted records and IDs. Independent Python checks corrected 20 rows to 19 and 19 IDs to 18.
- The user called out duplicate and revised filings, unit differences, gaps, unusual figures and loan chronology. Audit checks confirmed the patterns and identified separate annual-return gaps. The audit was approved before architecture design.
- Direct downloads failed DNS resolution. The local text matched a second web-reader retrieval after line normalization. Original server bytes remain unverified.
- The approved audit retains reported values, avoids speculative correction and avoids inferring a loan balance. See [audit](DATA_AUDIT.md) for evidence and verification.

## 31 December 2026 | Architecture proposal

- The user requested a pure TypeScript pipeline, an unknown-input result contract and server-first rendering with small interactive components. The [design](ARCHITECTURE.md) separates validation, duplicate handling and revision selection. It proposes explicit missing and unresolved states and source indices because filing IDs can repeat.
- The design omits API routes, persistent storage and global client state. A static snapshot requires rebuilding on refresh.
- Pending user approval. No application implementation, type checking, Vitest run or build has occurred.

## 31 December 2026 | Domain implementation

- The user approved the modular design and requested the processing layer before UI work. Implemented the nine domain modules, two Vitest suites and minimal npm/TypeScript configuration. No Next.js or UI work was started.
- Registry DNS failed. Installed cached Zod, Vitest and TypeScript through npm offline. Vite and the Rolldown plugin utility are pinned to cached compatible versions. The lockfile records the dependency graph. Clean online installation remains unverified.
- Implementation deviations from the proposal include category-plus-sequence issue IDs and row-by-row validation with immediate normalization. Original account values are kept in history. The server adapter is deferred. No speculative correction of unusual figures.
- First run had 23 passes and one failure. Strict checking also caught an audit test sorting a readonly array in place. Sorting a copy fixed test isolation. Added five more checks for evidence, disputed latest accounts, allotments, chronology and complete input.
- Strict checking succeeded and both Vitest suites passed all 29 tests, including a 10,000-row duplicate group. The audit regression reads the Markdown table and compares nine slots including filing dates, revenue, profit and margins at displayed precision. A direct run returned partial with five informational findings and five warnings. The source SHA-256 still matches the audit.
- Open review items are the accounts gap, annual-return coverage, unmatched earlier loan registration and two extreme financial comparisons. Await user approval before presentation work.

## Responsive frontend implementation

- The user approved the visual direction, requested responsive components and authorized a small alternate-dataset control. Built the App Router page, shared report components, a tailored shadcn-style Card, Tailwind styles, presentation adapter, evidence reader, JSON control and browser tests. No new financial calculations were introduced in React.
- The sample uses server rendering for the overview and story. Uploaded reports reuse the same view in the browser. Chose a 2 MiB and 10,000-row cap to bound local processing. Evidence dialogs hydrate public sample data and show one original row at a time. Tables use exact INR and charts use lakh rupees.
- Offline installation used locally cached packages because registry DNS was unavailable. The first type check ran before the stylesheet was saved. The first production browser test surfaced Recharts dimension warnings and a missing resource. Added initial chart dimensions and a site icon, rebuilt and reran.
- Final ESLint and strict type checks produced no diagnostics. All 33 tests across three Vitest files passed. Next.js production build completed with a static report. Chrome through Playwright verified widths 320, 390, 768 and 1440, chart/table and tooltip keyboard interactions, dialog keyboard focus restoration, timeline and issue disclosures, malformed/oversized/empty/invalid uploads, a long company name, negative profit and reset. No console errors, warnings or failed HTTP responses in the final run. Sample SHA-256 matched the audit.
- Pending review before deployment. No screen-reader certification, physical device testing or Vercel deployment performed.

## Business-owner review · 1 January 2027

The user requested plain English, source-level verification and explicit separation of facts, comparisons, missing documents and possible anomalies. The previous presentation selected isolated figures and described repayment too strongly. Moved the narrative into the pure domain layer. Five highlights and the timeline use the same evidence-linked notes. Every note records row indices and filing IDs. A gap links the surrounding statements because a missing record has no source ID of its own.

I chose a 25% absolute year-over-year revenue change as an editorial threshold to keep the story short. This does not change anomaly detection or financial selection. We show filing dates separately from event dates and make no claims about causes, compliance or a remaining loan balance. Added fixture-level checks for the source rows of each note and synthetic cases for an isolated repayment and nonconsecutive profit observations.

## Independent QA · 1 January 2027

The user requested negative testing before fixes and a permanent regression for each bug. The story review had passed 38 cases and the browser smoke test. Added 71 fixed-expectation QA cases. Five failed. A second targeted group reproduced two additional failures among three cases. No failed expectations were rewritten. Fixed six underlying problems covering metadata duplicates, revision note normalization, missing revision IDs, pre-close revision dates, conflicting shareholder counts and matching counts with multiple sources.

Final verification passed all 112 tests, ESLint, strict TypeScript, production build and the Chrome smoke test. See [QA_REPORT.md](QA_REPORT.md) for initial failures, final output, before-and-after stories, evidence and limitations. No deployment was performed.

## Release review · 1 January 2027

The user confirmed a public repository under ANKITDANDOTIYA. Reviewed the repository allowlist and added exclusions for credentials and generated files. Fixed overlapping financial pages for histories that do not divide evenly into ten years. Added keyboard access to scrollable evidence, accessible control labels and route type generation for a fresh checkout. Rechecked the original source checksum and the copy for download. The final local run passed all 112 tests, lint, strict type checks, the production build and Chrome smoke tests. The project chat digest uses visible exchanges only. It is not an exported transcript.
