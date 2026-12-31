"use client"
import { useState } from "react"
import {
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { TriangleAlert, ChartLine, Table2 } from "lucide-react"
import { money, pct, fy, type Point } from "../presentation/model"
import { Card } from "./ui/card"
import { FilingDetails } from "./Evidence"
const teal = "#087f75"
const amber = "#b46006"
function Plot({ years, profit }: { years: Point[]; profit: boolean }) {
  const key = profit ? "profit" : "revenue"
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke="#dbe4eb" strokeDasharray="3 4" />
      <XAxis
        dataKey="fy"
        tickFormatter={(v) => "’" + String(v).slice(-2)}
        tickLine={false}
        axisLine={false}
        minTickGap={7}
        tickMargin={10}
      />
      <YAxis
        width={52}
        tickFormatter={(v) =>
          Number((v / 1e7).toPrecision(3)).toLocaleString("en-IN", { maximumSignificantDigits: 3 })
        }
        tickLine={false}
        axisLine={false}
        tickCount={4}
      />
      <Tooltip
        isAnimationActive={false}
        content={({ active, payload }) => {
          const point = payload?.[0]?.payload as Point | undefined
          return active && point ? (
            <div role="status" className="tip">
              {fy(point.fy)}
              <br />
              {profit
                ? point.profit !== null && point.profit < 0
                  ? "Reported loss "
                  : "Reported profit "
                : "Reported revenue "}
              {money(point[key])}
              {point.state === "revised" && " · Updated accounts"}
              {point.warning && " · Verify before comparing"}
            </div>
          ) : null
        }}
      />
      <ReferenceLine y={0} stroke="#a4b3c3" />
      {years
        .filter((y) => y.state === "missing" || y.state === "unresolved")
        .map((y) => (
          <ReferenceLine
            key={y.fy}
            x={y.fy}
            stroke="#94a3b8"
            strokeDasharray="5 5"
            label={{ value: "Gap", fontSize: 11, fill: "#475569", position: "insideTop" }}
          />
        ))}
    </>
  )
  return (
    <div
      className="plot"
      role="group"
      aria-label={
        (profit ? "Profit and loss" : "Revenue") +
        " in lakh rupees. Use arrow keys or select Table for exact amounts."
      }
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        initialDimension={{ width: 280, height: 205 }}
      >
        {profit ? (
          <BarChart data={years} margin={{ right: 12, top: 9 }} accessibilityLayer>
            {axes}
            <Bar dataKey="profit" maxBarSize={32} radius={3} isAnimationActive={false}>
              {years.map((y) => (
                <Cell
                  key={y.fy}
                  fill={y.profit !== null && y.profit < 0 ? "#c0464b" : teal}
                  stroke={y.warning ? amber : "none"}
                  strokeWidth={y.warning ? 2 : 0}
                />
              ))}
            </Bar>
          </BarChart>
        ) : (
          <LineChart data={years} margin={{ left: 1, right: 16, top: 10 }} accessibilityLayer>
            {axes}
            <Line
              dataKey="revenue"
              type="linear"
              stroke={teal}
              strokeWidth={2.8}
              connectNulls={false}
              isAnimationActive={false}
              dot={({ cx, cy, index, payload }) =>
                typeof cy === "number" ? (
                  <circle
                    key={index}
                    cx={cx}
                    cy={cy}
                    r={payload.warning ? 5 : 3.5}
                    fill="white"
                    stroke={payload.warning ? amber : teal}
                    strokeWidth={2.5}
                  />
                ) : (
                  <g key={index} />
                )
              }
            />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
export function RevenueChart({ years }: { years: Point[] }) {
  return (
    <>
      <h3>
        Revenue <small>₹ lakh</small>
      </h3>
      <Plot years={years} profit={false} />
    </>
  )
}
export function ProfitLossChart({ years }: { years: Point[] }) {
  return (
    <>
      <h3>
        Profit & loss <small>₹ lakh · Losses below zero</small>
      </h3>
      <Plot years={years} profit />
    </>
  )
}
export function FinancialTable({ years }: { years: Point[] }) {
  return (
    <table>
      <caption>
        Amounts in rupees. Margin is profit divided by revenue. Revenue change compares the previous
        year. A dash means no valid comparison or figure.
      </caption>
      <thead>
        <tr>
          {["Period", "Revenue", "Profit / loss", "Margin", "Revenue change"].map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {years.map((y) => (
          <tr key={y.fy}>
            <th scope="row">
              {fy(y.fy)}
              <small>
                {
                  {
                    reported: "Reported",
                    revised: "Updated",
                    missing: "No accounts here",
                    unresolved: "Conflicting figures",
                  }[y.state]
                }
                {y.warning ? " · Review" : ""}
              </small>
              <FilingDetails sources={[...y.selected, ...y.alternatives]} label="Source" />
            </th>
            <td data-label="Revenue">{money(y.revenue)}</td>
            <td
              data-label="Profit / loss"
              className={y.profit !== null && y.profit < 0 ? "loss" : ""}
            >
              {money(y.profit)}
            </td>
            <td data-label="Margin">{pct(y.marginPct)}</td>
            <td data-label="Revenue change">{pct(y.revenueYoYPct)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
export function Performance({ years }: { years: Point[] }) {
  const [table, toggle] = useState(false)
  const [page, set] = useState(Math.max(0, years.length - 10))
  const points = years.slice(
    page,
    page === 0 && years.length > 10 ? years.length % 10 || 10 : page + 10,
  )
  const flags = points.filter((y) => y.warning)
  return (
    <Card className="panel performance">
      <div className="row">
        <h2>Financial performance</h2>
        <div className="toggle" role="group" aria-label="Financial display">
          <button aria-pressed={!table} onClick={() => toggle(false)}>
            <ChartLine />
            Charts
          </button>
          <button aria-pressed={table} onClick={() => toggle(true)}>
            <Table2 />
            Table
          </button>
        </div>
      </div>
      {!years.length ? (
        <p>No financial periods available. Review the timeline for other filings.</p>
      ) : (
        <>
          {years.length > 10 && (
            <div className="row">
              <button
                className="btn"
                disabled={page === 0}
                onClick={() => set(Math.max(0, page - 10))}
              >
                Earlier
              </button>
              {fy(points[0].fy)} – {fy(points[points.length - 1].fy)}
              <button
                className="btn"
                disabled={page + points.length >= years.length}
                onClick={() => set(page + points.length)}
              >
                Later
              </button>
            </div>
          )}
          {table ? (
            <FinancialTable years={points} />
          ) : (
            <>
              {points.some((y) => y.revenue !== null) ? (
                <RevenueChart years={points} />
              ) : (
                <p>No reported revenue for this period.</p>
              )}
              {points.some((y) => y.profit !== null) ? (
                <ProfitLossChart years={points} />
              ) : (
                <p>No reported profit or loss for this period.</p>
              )}
              <small>
                Axis labels show the starting year of each financial period. Gaps indicate
                unavailable figures.
              </small>
            </>
          )}
          {!!flags.length && (
            <a className="warn notice" href="#quality">
              <TriangleAlert />
              Check the reported figures for {flags.map((y) => fy(y.fy)).join(", ")}. Reported
              values are unchanged. A large change alone does not prove an error.
            </a>
          )}
        </>
      )}
    </Card>
  )
}
