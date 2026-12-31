# FileSure QA review

1 January 2027 · Independent expectations for the TypeScript pipeline

The first independent run added 71 cases to the existing 38. Five failed. A second targeted run added three cases and found two more failures before the implementation changed. Both suites were retained. The first suite's SHA-256 was C2D692068C78C222621E8371CE0EAE50E4ED631C0073F50BFE3D766B7C34AD77 before and after fixes.

## Failures reproduced

| Reproduction | Observed before | Corrected behavior |
|---|---|---|
| Same ID, exact copy with an extra metadata object | Both rows quarantined | Count once, preserve both references and schema notices |
| Original plus later revision with a blank ID | Revision won | Leave competing figures unresolved |
| Same case with ID absent | Revision won | Leave competing figures unresolved |
| Two copies of a revision marked Revised and a spaced lower-case equivalent | False conflict | Compare the recognized marker consistently |
| Annual returns for the same year list 2 and 8 shareholders | Summary blank with no warning | Link both sources to a visible conflict and withhold the count |
| Two distinct returns list 7 shareholders for the same period | Count dropped | Show 7 once with both sources |
| Competing accounts with a revision dated before 31 March closing | Revision overrode the original | Preserve chronology flags and withhold disputed figures |

No expected values were changed to turn a failure into a pass. The seven cases above are permanent regressions in [qa.test.ts](../tests/domain/qa.test.ts) and [ambiguity.test.ts](../tests/domain/ambiguity.test.ts).

## Test boundaries

- Calendar parsing covers ISO, day-first dates, century leap years, invalid days and missing or unsupported dates. March 31 and April 1 assertions distinguish event grouping from reporting periods.
- Unit checks assert exact integer paise, input units, decimal and exponent conversion, precision overflow and invalid values. Comparisons cover losses, break-even, zero denominators, unsorted periods, two missing years and strictly exclusive movement thresholds.
- Loan tests isolate lender, amount and chronology, including several loans at the same lender. These checks cannot establish a unique loan identity or the amount outstanding.
- Validation checks isolate malformed rows, unknown forms, missing fields, nested unexpected data, a 100,003-character company name and a 150,000-character description. Syntax errors are tested at the JSON decoder. The pure pipeline takes a parsed value. The upload UI catches syntax errors.
- The 5,000 distinct events and 10,000 repeated rows test correctness under volume. Neither is a latency benchmark.
- The regression fixture independently locks all nine annual positions in paise, all ten issue categories and severities including repeats, and both movement source pairs. The separate audit test compares against the Markdown financial table.

## Business-owner copy review

The examples below shorten the displayed wording. The reference column lists source IDs, never production selection constants.

| Before | After | Why it matters | Evidence |
|---|---|---|---|
| Incorporation | The company started with ₹1 lakh in capital. | Separates starting capital from funds raised later. | S1001 |
| Accounts | The first available accounts show ₹18.4 lakh in revenue and a ₹3.1 lakh loss. | Distinguishes sales from earnings. | S1014 |
| First reported profit | A ₹3.1 lakh loss became a ₹4.1 lakh profit the following year. | Shows the change across consecutive years. | S1014, S1042 |
| Revenue trend | Reported revenue rose 122.72%, from ₹96.4 lakh to ₹214.7 lakh. | Supplies both endpoints and counts equivalent records once. | S1042, S1081 twice |
| Equity funding | The company raised ₹45 lakh by issuing 15,000 shares. | Explains where the money came from. | S1077 |
| Loan repaid | Repayment was filed in June 2019 and registration in January 2020. The balance is unknown. | Filing dates do not identify the loan or establish settlement. | S1190, S1102 |
| Director left / joined | On 2 December 2020 the company reported Arvind Rao leaving and Farah Khan joining. | Distinguishes filing dates from effective dates. | S1130, S1131 |
| Accounts unavailable | The FY 2020–21 gap prevents a comparison with the next year. | A gap in this dataset does not prove a missed legal obligation. | S1129, S1166, S1171 bound the gap |
| Revised | Revenue changed from ₹402.9 lakh to ₹412.9 lakh and profit from ₹31.5 lakh to ₹29.8 lakh. | Explains the financial impact and which version is used. | S1166, S1171 |
| Compare with caution | Check the figures and units before relying on the fall and subsequent rise. | Retains unusual values and gives a concrete verification step. | S1204, S1239, S1266 |
| Latest results | FY 2024–25 reported ₹1,124.6 lakh of revenue and ₹102.3 lakh of profit. Verify the comparison. | Separates reported amounts from the reliability of the growth rate. | S1266, S1239 |

The narrative uses 25% as an editorial threshold for significant revenue changes. This is separate from the configured anomaly thresholds. All 12 sample notes have assertions for exact row indices. The 5 short highlights are a subset of these notes.

## Remaining limitations

Equivalent rows containing unexpected metadata use conservative exact serialized comparisons. Different metadata ordering may require review. Missing records can only be shown through the surrounding records and observed coverage. Financial precision lost before a JSON number reaches the pipeline cannot be reconstructed. The independent fixture is fictional and does not validate any company's filing compliance.


## Recorded output

The local working directory is abbreviated to the project root.

### vitest run --no-color

~~~text
RUN  v4.1.11 .

 Γ¥» tests/domain/qa.test.ts (71 tests | 5 failed) 625ms
     ├ù does not conflict on an exact duplicate with identical extra metadata 14ms
     ├ù does not promote an ambiguous or invalid revision 5 5ms
     ├ù does not promote an ambiguous or invalid revision 6 3ms
     ├ù recognizes a repeated revision marker after trimming and case normalization 5ms
     ├ù does not present conflicting shareholder counts as an issue-free dataset 4ms

ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ» Failed Tests 5 ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»

 FAIL  tests/domain/qa.test.ts > Reconciliation and evidence > does not conflict on an exact duplicate with identical extra metadata
AssertionError: expected { fy: 2022, selected: [], ΓÇª(9) } to match object { state: 'reported', profit: -6000 }
(9 matching properties omitted from actual)

- Expected
+ Received

  {
-   "profit": -6000,
-   "state": "reported",
+   "profit": null,
+   "state": "unresolved",
  }

 Γ¥» tests/domain/qa.test.ts:132:29
    130|     const row = { ...a, metadata: { tags: ["one"] } }
    131|     const r = run(row, structuredClone(row))
    132|     expect(r.financials[0]).toMatchObject({ state: "reported", profit:ΓÇª
       |                             ^
    133|     expect(r.financials[0].selected).toHaveLength(2)
    134|     expect(r.issues.some((i) => i.category === "schema")).toBe(true)

ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»[1/5]ΓÄ»

 FAIL  tests/domain/qa.test.ts > Reconciliation and evidence > does not promote an ambiguous or invalid revision 5
 FAIL  tests/domain/qa.test.ts > Reconciliation and evidence > does not promote an ambiguous or invalid revision 6
AssertionError: expected { fy: 2022, ΓÇª(10) } to match object { state: 'unresolved', ΓÇª(2) }
(8 matching properties omitted from actual)

- Expected
+ Received

  {
-   "profit": null,
-   "selected": [],
-   "state": "unresolved",
+   "profit": 5000,
+   "selected": [
+     {
+       "filingId": null,
+       "index": 1,
+     },
+   ],
+   "state": "revised",
  }

 Γ¥» tests/domain/qa.test.ts:168:29
    166|   ])("does not promote an ambiguous or invalid revision %#", (patch) =ΓÇª
    167|     const r = run(a, { ...revision, ...patch })
    168|     expect(r.financials[0]).toMatchObject({ state: "unresolved", selecΓÇª
       |                             ^
    169|     expect(r.issues.some((i) => i.category === "periodConflict")).toBeΓÇª
    170|   })

ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»[2/5]ΓÄ»

 FAIL  tests/domain/qa.test.ts > Reconciliation and evidence > recognizes a repeated revision marker after trimming and case normalization
AssertionError: expected 'unresolved' to be 'revised' // Object.is equality

Expected: "revised"
Received: "unresolved"

 Γ¥» tests/domain/qa.test.ts:173:35
    171|   it("recognizes a repeated revision marker after trimming and case noΓÇª
    172|     const r = run(a, revision, { ...revision, note: " revised " })
    173|     expect(r.financials[0].state).toBe("revised")
       |                                   ^
    174|     expect(r.financials[0].selected).toHaveLength(2)
    175|   })

ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»[3/5]ΓÄ»

 FAIL  tests/domain/qa.test.ts > Reconciliation and evidence > does not present conflicting shareholder counts as an issue-free dataset
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 Γ¥» tests/domain/qa.test.ts:193:7
    191|           i.affectedFilingIds.includes("r2"),
    192|       ),
    193|     ).toBe(true)
       |       ^
    194|   })
    195| })

ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»[4/5]ΓÄ»


 Test Files  1 failed | 4 passed (5)
      Tests  5 failed | 104 passed (109)
   Start at  00:36:33
   Duration  3.03s (transform 2.11s, setup 0ms, import 4.73s, tests 1.47s, environment 1ms)
~~~

### vitest run tests/domain/ambiguity.test.ts --no-color

~~~text
RUN  v4.1.11 .

 Γ¥» tests/domain/ambiguity.test.ts (3 tests | 2 failed) 92ms
   ├ù retains agreeing counts from distinct annual returns for one year, with both sources 54ms
   ├ù cannot use a revision from before the period closed to settle disputed figures 32ms

ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ» Failed Tests 2 ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»

 FAIL  tests/domain/ambiguity.test.ts > retains agreeing counts from distinct annual returns for one year, with both sources
AssertionError: expected undefined to deeply equal { fy: 2020, count: 7 }

- Expected:
{
  "count": 7,
  "fy": 2020,
}

+ Received:
undefined

 Γ¥» tests/domain/ambiguity.test.ts:13:45
     11|     ],
     12|   }).report!
     13|   expect(r.summary.lastShareholders?.value).toEqual({ fy: 2020, count:ΓÇª
       |                                             ^
     14|   expect(r.summary.lastShareholders?.sources.map((s) => s.index)).toEqΓÇª
     15|   expect(r.issues.some((i) => i.category === "periodConflict")).toBe(fΓÇª

ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»[1/2]ΓÄ»

 FAIL  tests/domain/ambiguity.test.ts > cannot use a revision from before the period closed to settle disputed figures
AssertionError: expected { fy: 2020, ΓÇª(10) } to match object { state: 'unresolved', profit: null }
(9 matching properties omitted from actual)

- Expected
+ Received

  {
-   "profit": null,
-   "state": "unresolved",
+   "profit": 9900,
+   "state": "revised",
  }

 Γ¥» tests/domain/ambiguity.test.ts:32:27
     30|     filings: [a, { ...a, id: "2", profit: 99, note: "Revised", filed: ΓÇª
     31|   }).report!
     32|   expect(r.financials[0]).toMatchObject({ state: "unresolved", profit:ΓÇª
       |                           ^
     33|   expect(r.issues.filter((i) => i.category === "order")).toHaveLength(ΓÇª
     34| })

ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»ΓÄ»[2/2]ΓÄ»


 Test Files  1 failed (1)
      Tests  2 failed | 1 passed (3)
   Start at  00:37:07
   Duration  1.73s (transform 327ms, setup 0ms, import 823ms, tests 92ms, environment 0ms)
~~~

### npm test -- --no-color

~~~text
> test
> vitest run --no-color


 RUN  v4.1.11 .


 Test Files  6 passed (6)
      Tests  112 passed (112)
   Start at  00:37:35
   Duration  2.74s (transform 1.72s, setup 0ms, import 5.29s, tests 2.16s, environment 1ms)
~~~

Exit code 0.

### npm run lint

~~~text
> lint
> eslint src tests
~~~

Exit code 0.

### npm run typecheck

~~~text
> typecheck
> tsc --noEmit
~~~

Exit code 0.

### npm run build

~~~text
> prebuild
> npm run sync:sample


> sync:sample
> node -e "const fs=require('node:fs');fs.mkdirSync('public',{recursive:true});fs.copyFileSync('data/filings.json','public/filings.json')"


> build
> next build --webpack

Γû▓ Next.js 16.2.6 (webpack)
- Experiments (use with caution):
  ┬╖ cpus: 2

  Creating an optimized production build ...
Γ£ô Compiled successfully in 9.6s
  Running TypeScript ...
  Finished TypeScript in 8.7s ...
  Collecting page data using 2 workers ...
  Generating static pages using 2 workers (0/4) ...
  Generating static pages using 2 workers (1/4)
  Generating static pages using 2 workers (2/4)
  Generating static pages using 2 workers (3/4)
Γ£ô Generating static pages using 2 workers (4/4) in 1061ms
  Finalizing page optimization ...
  Collecting build traces ...

Route (app)
Γöî Γùï /
Γö£ Γùï /_not-found
Γöö Γùï /icon.svg


Γùï  (Static)  prerendered as static content
~~~

Exit code 0.

### Browser smoke test

Chrome ran tests/browser.mjs against the rebuilt production report using a temporary local Next.js server. Exit code 0.

~~~text
Responsive widths, charts, table, keyboard, disclosures, uploads and reset verified []
~~~

## Release verification · 1 January 2027

- npm test -- --no-color completed with 6 files and 112 tests passing in 3.08 seconds.
- npm run lint and npm run typecheck both exited 0. Type checking now generates Next.js route declarations before running tsc.
- npm run build exited 0 with four static pages generated. The build copied the source into the public download location.
- The production Chrome smoke test exited 0 with no console or request failures. It now also checks keyboard focusability of the source text and a 13-year history. Earlier shows the first three years, and Later returns to the most recent ten. Previously the pages overlapped.

These results refer to the local production build. Public deployment verification is a separate check.
