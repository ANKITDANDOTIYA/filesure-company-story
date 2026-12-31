# Company Story walkthrough

Aim for about seven minutes. Speak in your own words. Start on the report with the sample loaded. Keep the audit, domain folder, QA report and a narrow browser view ready. Hide personal tabs and notifications. Show only a verified live URL or identify the local build.

## 0:00–0:45 · Start with the business question

I built this for someone who wants to understand a company quickly without knowing the names of corporate forms. The data here is fictional. My first question was what a business owner would want to see in a minute. I chose the latest figures, the events that explain the journey and the places where the records need a closer look.

Point to the reporting year and the warning count.

## 0:45–1:35 · Read the snapshot

For FY 2024–25, the company reported about ₹11.25 crore in revenue and ₹1.02 crore in profit. That works out to a 9.10% margin. It reported profits in six of the eight years with results. The timeline spans nine years, so that distinction matters.

Open the loss-to-profit insight. The company reported a ₹3.1 lakh loss and a ₹4.1 lakh profit the following year. These two records are the basis for the comparison. Select Next and close with Escape.

## 1:35–2:30 · Show the charts and the gap

Revenue and profit use separate scales so the losses stay visible. Notice the break in FY 2020–21. There is no account for that year in this dataset. Zero would mean the company reported no revenue, which is a different claim.

Switch to Table. Show the unavailable growth comparison after the gap. In FY 2023–24 revenue falls from ₹6.38 crore to ₹8.91 lakh. The next comparison looks enormous. A unit problem is possible, but these records do not prove that. I left the original values in place and asked the reader to verify them.

## 2:30–3:35 · Explain what changed

Open the share issue and board changes. The company recorded ₹45 lakh from issuing 15,000 shares. The director entries tell us when the changes were reported. They do not establish why anyone left.

Open FY 2021–22. The original statement reports a ₹31.5 lakh profit and the revised one reports ₹29.8 lakh. The later document is explicitly marked as revised, so the chart uses it. Both versions remain available.

Show the loan dates. The repayment record appears before the registration. They share an amount and lender but lack a unique loan reference. I cannot say how much the company owes from that information.

## 3:35–4:40 · Trace a number through the code

Open src/domain/process.ts and the architecture diagram. The same function receives the built-in sample and alternative uploads. Zod checks each record, so one invalid row need not erase the story. I normalize the dates and currency, group repeated IDs and then resolve revisions by financial year.

Open the two S1081 records. They use different date formats but describe the same filing. The pipeline keeps both row positions and counts the figures once. That is also why the evidence viewer uses the source index alongside the ID.

The sample is rendered during the Next.js build. Uploaded JSON stays in the browser. There is no external model calculating or rewriting financial values.

## 4:40–5:45 · Show how AI was guided

Open the steering log. I asked for a data audit before code and approved the architecture separately. The first AI estimate counted 20 records. An independent check found 19. That mistake was useful because it showed why the expected values should come from a separate calculation.

I also challenged the idea of treating unusual numbers as obvious errors. The final rule is to preserve what was reported and show the reason for review. The application makes those decisions using deterministic rules.

## 5:45–6:35 · Demonstrate testing

Open the QA report and run npm test if time permits. I asked for tests that could fail the implementation. One example was a revised statement without an ID. The old code let it replace an original. The fixed version keeps the period unresolved. Another example was conflicting annual shareholder counts. The report now explains why it cannot select a count.

Show the final test count and the source-row assertions. Avoid claiming test coverage percentages or a full accessibility audit.

## 6:35–7:20 · Finish on mobile

Switch to a 390-pixel viewport. Show the compact financial cards, table, expandable year and original record dialog. Open JSON accepts a local file up to 2 MiB and 10,000 rows. If demonstrating an alternate dataset, use fictional records and reset afterwards.

Close with the main point. A business owner can see the result quickly, and a professional who questions it can follow the evidence back to the exact record.
