import { chromium } from "playwright"
import assert from "node:assert/strict"
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" })
try {
  const page = await browser.newPage()
  const errors = []
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") errors.push(m.text())
  })
  page.setDefaultTimeout(8000)
  await page.goto(process.env.REPORT_URL || "http://127.0.0.1:3291", { waitUntil: "networkidle" })
  const fits = async () =>
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      "Page overflow",
    )
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await page.waitForTimeout(320)
    await fits()
    assert.equal(await page.locator(".plot svg.recharts-surface").count(), 2)
    await page.screenshot({ path: "work/check" + width + ".png" })
  }
  const button = (name) => page.getByRole("button", { name, exact: true }).first()
  await button("Table").click()
  assert(await page.getByText("₹11,24,60,000", { exact: true }).count())
  await fits()
  await button("Charts").click()
  const graph = page.locator(".plot [role=application]").first()
  await graph.focus()
  await page.keyboard.press("ArrowRight")
  await page.locator(".plot .tip").first().waitFor()
  await page.keyboard.press("Escape")
  const evidence = button("Evidence")
  await evidence.focus()
  await page.keyboard.press("Enter")
  await page.locator("dialog[open]").waitFor()
  assert.equal(await page.locator("dialog pre").getAttribute("tabindex"), "0")
  await page.keyboard.press("Escape")
  assert(await evidence.evaluate((e) => e === document.activeElement))
  await page.locator(".year summary").first().click()
  await page.locator(".issue summary").first().click()
  await fits()
  const upload = async (data) =>
    page.locator("input[type=file]").setInputFiles({
      name: "sample.json",
      mimeType: "application/json",
      buffer: Buffer.from(data),
    })
  await upload("not-json")
  await page.getByText(/Invalid JSON syntax/).waitFor()
  await upload(" ".repeat(2097153))
  await page.getByText(/Choose a non-empty/).waitFor()
  await upload('{"filings":[]}')
  await page.getByText("No filings available").waitFor()
  await upload("{}")
  await page.getByText("Unable to build this report").waitFor()
  const company = "Demo".repeat(50)
  await upload(
    JSON.stringify({
      company,
      filings: [
        {
          form: "Accounts",
          id: "a",
          filed: "2021-09-10",
          financial_year: "2020-21",
          unit: "rupees",
          revenue: 250000,
          profit: -75000,
        },
        null,
      ],
    }),
  )
  await page.getByText(company).waitFor()
  await page.waitForTimeout(300)
  await fits()
  assert(await page.getByText("−₹75,000", { exact: true }).count())
  await upload(
    JSON.stringify({
      company: "Long history",
      filings: Array.from({ length: 13 }, (_, i) => ({
        id: "file" + i,
        form: "Accounts",
        filed: 2011 + i + "-09-01",
        financial_year: 2010 + i + "-" + (11 + i),
        unit: "rupees",
        revenue: 100 + i,
        profit: 10,
      })),
    }),
  )
  await page.getByText("Long history").waitFor()
  await button("Table").click()
  const rows = page.locator("tbody tr")
  assert.equal(await rows.count(), 10)
  await button("Earlier").click()
  assert.equal(await rows.count(), 3)
  await button("Later").click()
  assert.equal(await rows.count(), 10)
  assert.match(await rows.first().innerText(), /2013/)
  await fits()
  await button("Reset").click()
  await page.getByText("Fictional data").waitFor()
  console.log(
    "Responsive widths, charts, table, keyboard, disclosures, uploads and reset verified",
    errors,
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
