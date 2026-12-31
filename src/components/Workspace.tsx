"use client"
import { useState } from "react"
import dynamic from "next/dynamic"
import { Upload, Layers, RotateCcw } from "lucide-react"
import type { decode } from "../presentation/model"
const LocalReport = dynamic(() => import("./Report").then((m) => m.Report))
export function Workspace({ children }: { children: React.ReactNode }) {
  const [data, set] = useState<ReturnType<typeof decode> | null>(null)
  const [message, notify] = useState("")
  const [loading, busy] = useState(false)
  const [version, bump] = useState(0)
  async function read(file: File) {
    busy(true)
    try {
      const { maxBytes, decode } = await import("../presentation/model")
      if (!/\.json$/i.test(file.name) || !file.size || file.size > maxBytes)
        throw Error("Choose a non-empty .json file up to 2 MiB.")
      const content = await file.text()
      const parsed = decode(content, true)
      set(parsed)
      bump((v) => v + 1)
      notify("Local file · " + file.name + " · Processed in this browser")
    } catch (e) {
      notify(
        (e instanceof SyntaxError
          ? "Invalid JSON syntax."
          : e instanceof Error
            ? e.message
            : "Cannot read this file.") + " The current report is unchanged.",
      )
    } finally {
      busy(false)
    }
  }
  return (
    <>
      <a className="skip" href="#report">
        Skip to report
      </a>
      <header className="mast">
        <div className="wrap flex items-center justify-between gap-3 flex-wrap">
          <div className="brand flex items-center gap-3">
            <span className="logo">
              <Layers size={22} />
            </span>
            <div>
              <b>FileSure</b>
              <small>ASSESSMENT</small>
            </div>
            <span className="divider" />
            Company Story
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="demo">{data ? "Local dataset" : "Fictional data"}</span>
            {data && (
              <button
                className="btn"
                onClick={() => {
                  set(null)
                  notify("")
                }}
              >
                <RotateCcw />
                Reset
              </button>
            )}
            <label className="btn upload">
              <Upload /> {loading ? "Reading…" : "Open JSON"}
              <input
                type="file"
                accept=".json,application/json"
                aria-label="Open local JSON, maximum 2 MiB and 10,000 rows"
                disabled={loading}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ""
                  if (f) void read(f)
                }}
              />
            </label>
          </div>
        </div>
      </header>
      <main className="wrap" id="report" tabIndex={-1}>
        <div role="status" className="message">
          {message}
        </div>
        {data ? <LocalReport key={version} {...data} /> : children}
      </main>
      <footer>
        <div className="wrap">
          Independent FileSure assessment project · Not an official FileSure product. The{" "}
          <a href="https://careers.filesure.in/public/data/filings.json">sample dataset</a> is
          fictional.{" "}
          <a href="/filings.json" download>
            Download sample JSON
          </a>
          . Local uploads stay in this browser (JSON, 2 MiB and 10,000 rows maximum).
        </div>
      </footer>
    </>
  )
}
