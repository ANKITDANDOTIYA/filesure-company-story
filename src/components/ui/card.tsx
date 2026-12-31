import type { ComponentProps } from "react"
import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

// shadcn/ui Card adapted to the report's quieter border treatment.
export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={twMerge(clsx("rounded-2xl border border-slate-200 bg-white", className))}
      {...props}
    />
  )
}
