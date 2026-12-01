"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import { cn } from "@/lib/utils";

import {
  fmtCompactMoney,
  fmtMoney,
  fmtNumber,
  monthShort,
} from "../_data/dashboard-format";
import type { DashboardTrendPoint } from "../_types/dashboard.types";

type Metric = "orderValue" | "orders" | "commission" | "newStores";

const METRICS: {
  id: Metric;
  label: string;
  money: boolean;
  /** Sentence for the summary line. */
  noun: string;
}[] = [
  { id: "orderValue", label: "Order Value", money: true, noun: "in orders" },
  { id: "orders", label: "Orders", money: false, noun: "orders" },
  { id: "commission", label: "Commission", money: true, noun: "commission" },
  { id: "newStores", label: "New Stores", money: false, noun: "new stores" },
];

const valueOf = (point: DashboardTrendPoint, metric: Metric) =>
  metric === "newStores"
    ? point.newWholesalers + point.newRetailers
    : point[metric];

/**
 * One metric at a time over the last 12 months — a single series on a single
 * axis, so the title names it and no legend is needed. Switching metric swaps
 * the series rather than stacking a second scale beside it.
 */
export default function TrendChart({
  data,
  loading,
}: {
  data?: DashboardTrendPoint[];
  loading?: boolean;
}) {
  const [metric, setMetric] = useState<Metric>("orderValue");
  const meta = METRICS.find((m) => m.id === metric)!;
  const format = (value: number) =>
    meta.money ? fmtMoney(value) : fmtNumber(value);

  const rows = (data ?? []).map((point) => ({
    month: monthShort(point.month),
    label: monthShort(point.month, true),
    value: valueOf(point, metric),
    point,
  }));
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const best = rows.reduce<(typeof rows)[number] | null>(
    (top, row) => (!top || row.value > top.value ? row : top),
    null,
  );

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-2">
      <div className="mb-1 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            {meta.label} · last 12 months
          </h3>
          {loading ? (
            <Skeleton className="mt-1 h-4 w-56" />
          ) : (
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                {format(total)}
              </span>{" "}
              {meta.noun}
              {best && best.value > 0 && (
                <>
                  {" "}
                  · best month {best.label} ({format(best.value)})
                </>
              )}
            </p>
          )}
        </div>

        {/* Metric switch — one series at a time */}
        <div
          role="tablist"
          aria-label="Chart metric"
          className="flex shrink-0 rounded-lg border border-border bg-muted/40 p-0.5"
        >
          {METRICS.map((m) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={metric === m.id}
              onClick={() => setMetric(m.id)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                metric === m.id
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Skeleton className="mt-4 h-[280px] w-full rounded-lg" />
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart
            data={rows}
            margin={{ top: 20, right: 8, left: 0, bottom: 0 }}
            barCategoryGap="28%"
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              stroke="var(--muted-foreground)"
              style={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              dy={8}
            />
            <YAxis
              stroke="var(--muted-foreground)"
              style={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={52}
              allowDecimals={!["orders", "newStores"].includes(metric)}
              tickFormatter={(value: number) =>
                meta.money ? fmtCompactMoney(value) : fmtNumber(value)
              }
            />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.5 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as (typeof rows)[number];
                return (
                  <div className="rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-lg">
                    <p className="text-xs text-muted-foreground">{row.label}</p>
                    <p className="text-sm font-semibold tabular-nums">
                      {format(row.value)}
                    </p>
                    {metric === "newStores" && (
                      <p className="text-[11px] text-muted-foreground">
                        {row.point.newWholesalers} wholesalers ·{" "}
                        {row.point.newRetailers} retailers
                      </p>
                    )}
                    {metric === "orderValue" && (
                      <p className="text-[11px] text-muted-foreground">
                        {row.point.orders} orders
                      </p>
                    )}
                  </div>
                );
              }}
            />
            <Bar
              dataKey="value"
              name={meta.label}
              fill="var(--primary)"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
