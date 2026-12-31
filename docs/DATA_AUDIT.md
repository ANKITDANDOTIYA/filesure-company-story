# FileSure company filings | Data audit

31 December 2026 · Tarangini Packaging Private Limited · Fictional data

**Approved and implemented.** Use eight reported annual observations over nine financial years. Keep the gap, disclose the revision and show the reported FY 2023–24 figures with a warning. The records do not establish a loan balance or a reporting error.

## Source and scope

[FileSure JSON](https://careers.filesure.in/public/data/filings.json) · [Local snapshot](../data/filings.json)

Direct curl and Node downloads failed DNS resolution. The web reader returned 167 numbered lines. After removing reader labels, the saved text matched a second retrieval line by line, ignoring line endings and final newline. No JSON fields, values or row order were edited. Original transport bytes and whitespace are unverified. Local SHA-256 only:

    9335a66dbb4b125405e636d7834842e574d883b0b163a45a7dd30ecfd5e65f46

**Correction to Phase 0.** 19 rows, 18 unique IDs, eight forms. The earlier 20 rows and 19 IDs were each one too high. Ten accounts rows minus one semantic duplicate and one superseded version give eight selected statements.

Rows below are one-based. Row n maps to /filings/(n−1) in the snapshot. For every rule, retain the snapshot hash, row index, ID, raw fields, interpreted values, decision and all contributing rows. Never use ID alone as the source key. IDs here describe evidence only.

## Observed schema and proposed contract

No formal schema was supplied. Required means needed for the indicated interpretation. Preserve partial rows and suppress only unsupported conclusions.

- Root object contains company (string), filings (array of objects) and note (string). Require filings for processing. Company is needed for identification. Preserve the optional note, which identifies the example as fictional.
- All 19 rows have id, form and filed (nonempty strings) and financial_year (string or null). Require ID for reconciliation, form for classification and a valid filed date for chronology. Keep undated rows outside dated sorting.
- Require a consecutive YYYY–YY period for Accounts and Annual return. All 13 such rows supply it. The six other rows explicitly use null, which is appropriate. Do not manufacture a period from filed.

| Form | Rows | Additional fields needed for a complete record | Optional |
|---|---|---|---|
| Incorporation | 1 S1001 | directors string array, capital_inr nonnegative number | — |
| Accounts | 2, 4, 7–8, 10, 13–14, 16, 18–19 | unit string, revenue and profit finite numbers | note string, present only on S1171 |
| Annual return | 3 S1015, 5 S1043, 17 S1205 | shareholders nonnegative integer | — |
| Share allotment | 6 S1077 | shares positive integer, raised_inr nonnegative number | — |
| Loan registered | 9 S1102 | lender string, amount_inr positive number | — |
| Loan repaid | 15 S1190 | lender string, amount_inr positive number | — |
| Director left | 11 S1130 | name string | — |
| Director joined | 12 S1131 | name string | — |

No unknown forms or unexpected keys relative to this inventory. Preserve future extra keys, show unknown forms generically and flag unsupported interpretations. Do not discard an entire dataset for a single malformed field.

## Independent financial verification

A one-off Python check parsed JSON decimals with Decimal, multiplied each raw amount by its declared factor, parsed dates strictly and computed profit / revenue × 100. Selection and movements were reviewed separately from application logic. No application engine was used. Amounts below are rupees. Lag is calendar days from an assumed 31 March year-end, not a statutory deadline.

| FY | Source row / ID | Filed | Lag | Raw revenue / profit and unit | Revenue INR | Profit INR | Margin |
|---|---|---|---:|---|---:|---:|---:|
| 2016–17 | 2 S1014 | 2017-10-28 | 211 | 1840000 / −310000 rupees | 1,840,000 | −310,000 | −16.85% |
| 2017–18 | 4 S1042 | 2018-10-30 | 213 | 96.4 / 4.1 lakhs | 9,640,000 | 410,000 | 4.25% |
| 2018–19 | 7–8 S1081 | 2019-10-29 | 212 | 214.7 / 18.2 lakhs | 21,470,000 | 1,820,000 | 8.48% |
| 2019–20 | 10 S1129 | 2021-01-12 | 287 | 198.3 / −22.6 lakhs | 19,830,000 | −2,260,000 | −11.40% |
| 2020–21 | No accounts | — | — | — | — | — | — |
| 2021–22 | 14 S1171 | 2022-12-15 | 259 | 412.9 / 29.8 lakhs | 41,290,000 | 2,980,000 | 7.22% |
| 2022–23 | 16 S1204 | 2023-10-29 | 212 | 6.38 / 0.54 crores | 63,800,000 | 5,400,000 | 8.46% |
| 2023–24 | 18 S1239 | 2024-10-30 | 213 | 8.91 / 0.77 lakhs | 891,000 | 77,000 | 8.64% |
| 2024–25 | 19 S1266 | 2025-10-30 | 213 | 1124.6 / 102.3 lakhs | 112,460,000 | 10,230,000 | 9.10% |

All ten accounts rows have a recognized unit and both numeric values. No null, missing, zero or structurally invalid financial values. All four explicit INR fields are present and positive. Negative profits are valid losses. Never substitute zero for missing values. Use exact decimal conversion, reject unsupported precision rather than silently rounding and round only for display.

## Confirmed structure, ordering and coverage

The final column distinguishes safe automated action from public warnings. Every row references the evidence to retain alongside the decision.

| Evidence | Business impact and proposed handling | Automation and visibility |
|---|---|---|
| S1014 rupees ×1, S1204 crores ×10,000,000, remaining eight accounts rows lakhs ×100,000. S1001, S1077, S1102, S1190 already INR ×1 | Raw comparisons distort growth. Convert each monetary field once and show raw unit and factor in details. Keep initial capital separate from allotment proceeds. | Safe for recognized units. Method note only. Warn and withhold unknown conversions. |
| Row 7 S1081 uses 29/10/2019. Other 18 dates use YYYY-MM-DD, including row 8 with 2019-10-29 | String sorting can misorder events. Parse DD/MM/YYYY and ISO strictly as calendar dates. All dates valid. | Safe here. Log both spellings. Warn on invalid or ambiguous dates. |
| S1081 rows 7–8 agree on every field after date parsing. No literal duplicate, no other semantic match across IDs and no conflicting repeated ID | Double counting exaggerates activity. Compare full normalized payloads, including notes. Count once, link both rows. | Safe for equivalent same-ID rows. Visible resolution note. For conflicting IDs preserve both, warn and withhold disputed results. Different IDs alone never justify merging. |
| S1166 row 13 filed 2022-10-27 reports 402.9 / 31.5 lakhs, INR 40,290,000 / 3,150,000. S1171 row 14 explicitly marked Revised follows 49 days later | Same FY. Revised revenue rises INR 1,000,000 and profit falls INR 170,000. Summing both misstates performance. | Select the sole clearly later revision for the same period, retain comparison and show Revised badge. Warn if precedence is ambiguous. |
| S1129 to S1166/S1171 skips FY 2020–21 | Unknown performance breaks consecutive comparisons. Generate internal gaps from observed FY bounds, leave charts disconnected and suppress YoY across gaps. | Safe detection. Visible gap warning. No inference of noncompliance. |
| Annual returns only S1015 FY 2016–17 filed 2017-11-26, S1043 FY 2017–18 filed 2018-11-29 and S1205 FY 2022–23 filed 2023-11-28 | Counts 2, 2 and 5 are snapshots. FY 2018–19 through 2021–22 and FY 2023–24 through 2024–25 lack returns within accounts coverage. Timing of ownership changes is unknown. | Automatically label last observed FY. Visible coverage caveat. Never carry forward as current or infer unfiled returns. |
| Row 10 S1129 precedes rows 11–12 S1130/S1131 dated 2020-12-02. Row 15 S1190 belongs between rows 6 S1077 and 7 S1081 | Two backward steps in source order. Sort a derived filing view by date with source index as tie-breaker. Same-day director filings establish no intraday order. | Safe derived sort. Method note only. Retain all original positions. |
| All 13 FY-bearing records were filed after period end. S1129 is in January of the next calendar year after FY end, unlike the October–December filings | Filing-year grouping would misattribute performance and could conceal a gap. Keep separate FY and filed labels. S1129 has the longest observed lag. | Safe grouping. Show both dates, no legal lateness warning. Filing dates do not prove transaction dates. |

## Possible business anomalies and genuine changes

| Evidence | Interpretation and action | Automation and visibility |
|---|---|---|
| S1190 Sample Bank repayment filed 2019-06-30, S1102 registration filed 2020-01-20, both INR 12,000,000 | Repayment filing precedes registration by 204 days. Matching lender and amount suggest a possible pair. No loan ID or effective dates prove it. Retain both and avoid a balance or settlement claim. | Automatically flag candidate pairs only. Visible review warning linking both rows. Never swap dates. |
| S1204 → S1239 → S1266 revenue −98.60% then +12,521.77%, profit −98.57% then +13,185.71% | Margins remain 8.46%, 8.64%, 9.10%. A scale issue is plausible, but proportional business changes also fit. Preserve declared lakhs. Qualify both comparisons and avoid an unqualified growth headline. | Automatic arithmetic and flag only. Visible warning on S1239 and both affected intervals. Show all three raw pairs. |
| S1014 → S1042 shifts from loss to profit, revenue +423.91%. S1081 → S1129 revenue −7.64%, profit falls INR 4,080,000 into loss | Important turnaround and later reversal. The first year includes incorporation, so equal trading durations are uncertain. S1171 is profitable again, but the exact recovery year is unknown. | Safe factual narrative. No data-error warning. Show absolute profit changes across sign changes. |

**Review policy.** Compare consecutive available FYs only when exactly one year apart. For positive bases use (current / prior − 1) × 100. Flag revenue declines over 90% or increases over 1,000%, and check positive profit movements separately for corroboration. Group connected alerts without claiming a cause. These thresholds are review heuristics, not accounting rules. Avoid percentage profit growth across losses or zero and suppress margin for nonpositive revenue. Never infer missing years outside observed bounds.

## Verification

The 31 March year-end convention, explicit later revision rule and configurable thresholds were adopted. The regression suites compare the table above and a separate set of integer-paise expectations with actual output. Both passed for the same source checksum. See [QA report](QA_REPORT.md).
