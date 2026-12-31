"use client"
import { createContext, useContext, useRef, useState } from "react"
import { X, FileText, ChevronLeft, ChevronRight } from "lucide-react"
import type { Source } from "../domain/types"
const Evidence = createContext<(indices: number[]) => void>(() => {})
export function FilingDetails({
  sources,
  label = "View records",
}: {
  sources: readonly Source[]
  label?: string
}) {
  const show = useContext(Evidence)
  return sources.length ? (
    <button className="link" onClick={() => show([...new Set(sources.map((s) => s.index))])}>
      <FileText />
      {label}
    </button>
  ) : null
}
export function Records({ raw, children }: { raw: unknown[]; children: React.ReactNode }) {
  const [indices, set] = useState<number[]>([])
  const [i, go] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const index = indices[i]
  return (
    <Evidence.Provider
      value={(list) => {
        set(list)
        go(0)
        dialog.current?.showModal()
      }}
    >
      {children}
      <dialog ref={dialog} aria-labelledby="source-title">
        <div className="row">
          <h2 id="source-title">Original filing</h2>
          <button
            className="btn"
            aria-label="Close original filing"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {index !== undefined && (
          <>
            <p aria-live="polite">
              Source row {index + 1} · Record {i + 1} of {indices.length}
            </p>
            <pre tabIndex={0} aria-label="Original JSON record">
              {JSON.stringify(raw[index], null, 2)}
            </pre>
            <div className="row">
              <button className="btn" disabled={!i} onClick={() => go(i - 1)}>
                <ChevronLeft />
                Previous
              </button>
              <button className="btn" disabled={i + 1 >= indices.length} onClick={() => go(i + 1)}>
                Next
                <ChevronRight />
              </button>
            </div>
          </>
        )}
      </dialog>
    </Evidence.Provider>
  )
}
export function Browse({ count }: { count: number }) {
  const show = useContext(Evidence)
  return (
    <button className="link" onClick={() => show(Array.from({ length: count }, (_, i) => i))}>
      Browse {count} original records
    </button>
  )
}
