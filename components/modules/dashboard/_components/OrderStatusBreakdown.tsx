"use client";

import { Skeleton } from "@/components/ui/skeleton/Skeleton";

import { fmtNumber, ORDER_STATUS_LABELS } from "../_data/dashboard-format";
import type { DashboardOverview } from "../_types/dashboard.types";

/**
 * Orders in the period by status — a magnitude comparison, so plain bars in
 * one hue, sorted largest first, with the count written beside each. The
 * status name is the label; colour carries nothing on its own.
 */
export default function OrderStatusBreakdown({
  data,
  loading,
}: {
  data?: DashboardOverview;
  loading?: boolean;
}) {
  const rows = data?.orders.byStatus ?? [];
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const max = Math.max(1, ...rows.map((row) => row.count));

  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-4 sm:p-5">
      <h3 className="text-lg font-semibold text-foreground">
        Orders by Status
      </h3>
      <p className="text-xs text-muted-foreground">
        {loading ? "…" : `${fmtNumber(total)} orders in the selected period`}
      </p>

      <div className="mt-5 flex-1 space-y-3.5">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full rounded-md" />
          ))
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No orders in this period.
          </p>
        ) : (
          rows.map((row) => {
            const share = total ? Math.round((row.count / total) * 100) : 0;
            return (
              <div
                key={row.status}
                title={`${ORDER_STATUS_LABELS[row.status] ?? row.status}: ${row.count} (${share}%)`}
              >
                <div className="mb-1 flex items-baseline justify-between text-sm">
                  <span className="text-foreground">
                    {ORDER_STATUS_LABELS[row.status] ?? row.status}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {fmtNumber(row.count)}
                    </span>{" "}
                    · {share}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full bg-primary"
                    style={{
                      width: `${Math.max(2, (row.count / max) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {!loading && data && (
        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-border pt-4 text-center">
          {[
            { label: "Open", value: data.orders.open },
            { label: "Delivered", value: data.orders.delivered },
            { label: "Cancelled", value: data.orders.cancelled },
          ].map((item) => (
            <div key={item.label}>
              <p className="text-lg font-semibold tabular-nums text-foreground">
                {fmtNumber(item.value)}
              </p>
              <p className="text-[11px] text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
