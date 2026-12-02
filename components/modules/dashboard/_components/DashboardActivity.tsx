"use client";

import Link from "next/link";
import {
  Ban,
  Mail,
  MessageSquare,
  ShoppingCart,
  Store,
  UserPlus,
} from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton/Skeleton";

import {
  fmtMoney,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  timeAgo,
} from "../_data/dashboard-format";
import type {
  DashboardActivityData as ActivityData,
  DashboardActivityType,
} from "../_types/dashboard.types";

const FEED_ICON: Record<
  DashboardActivityType,
  { icon: React.ElementType; className: string }
> = {
  store_joined: { icon: Store, className: "bg-primary/10 text-primary" },
  user_joined: { icon: UserPlus, className: "bg-info/10 text-info" },
  order_placed: { icon: ShoppingCart, className: "bg-success/10 text-success" },
  store_suspended: {
    icon: Ban,
    className: "bg-destructive/10 text-destructive",
  },
  contact_message: {
    icon: MessageSquare,
    className: "bg-warning/10 text-warning",
  },
  newsletter_subscribed: {
    icon: Mail,
    className: "bg-muted text-muted-foreground",
  },
};

/**
 * Under the charts: the latest orders on the platform, the busiest
 * wholesalers in the period, and a feed of everything else that happened.
 */
export default function DashboardActivity({
  data,
  loading,
}: {
  data?: ActivityData;
  loading?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Recent orders */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-2">
        <h3 className="mb-4 text-lg font-semibold text-foreground">
          Recent Orders
        </h3>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-md" />
            ))}
          </div>
        ) : !data?.recentOrders.length ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No orders yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="pb-3 font-semibold">Order</th>
                  <th className="pb-3 font-semibold">Retailer → Wholesaler</th>
                  <th className="pb-3 text-right font-semibold">Amount</th>
                  <th className="pb-3 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr
                    key={order._id}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="py-3">
                      <p className="font-medium text-foreground">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {timeAgo(order.createdAt)}
                      </p>
                    </td>
                    <td className="py-3">
                      <p className="line-clamp-1 text-foreground">
                        {order.retailer?.companyName ?? "—"}
                      </p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        to {order.wholesaler?.companyName ?? "—"}
                      </p>
                    </td>
                    <td className="py-3 text-right font-medium tabular-nums text-foreground">
                      {fmtMoney(order.grandTotal)}
                    </td>
                    <td className="py-3 text-right">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${
                          ORDER_STATUS_STYLES[order.orderStatus] ??
                          "bg-muted text-muted-foreground"
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.orderStatus] ??
                          order.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Latest activity */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 lg:row-span-2">
        <h3 className="mb-4 text-lg font-semibold text-foreground">
          Latest Activity
        </h3>
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-md" />
            ))}
          </div>
        ) : !data?.feed.length ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Nothing has happened yet.
          </p>
        ) : (
          <ol className="relative space-y-4">
            {data.feed.map((item, index) => {
              const { icon: Icon, className } = FEED_ICON[item.type];
              const content = (
                <div className="flex gap-3">
                  <div
                    className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${className}`}
                  >
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    {item.description && (
                      <p className="truncate text-xs text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {timeAgo(item.at)}
                    </p>
                  </div>
                </div>
              );
              return (
                <li key={`${item.type}-${index}`}>
                  {item.link ? (
                    <Link
                      href={item.link}
                      className="-m-1.5 block rounded-lg p-1.5 transition-colors hover:bg-muted/50"
                    >
                      {content}
                    </Link>
                  ) : (
                    content
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* Top wholesalers */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-2">
        <h3 className="text-lg font-semibold text-foreground">
          Top Wholesalers
        </h3>
        <p className="mb-4 text-xs text-muted-foreground">
          By order value in the selected period
        </p>
        {loading ? (
          <Skeleton className="h-32 w-full rounded-md" />
        ) : !data?.topWholesalers.length ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No orders in this period.
          </p>
        ) : (
          <ul className="space-y-3">
            {data.topWholesalers.map((row, index) => {
              const max = data.topWholesalers[0]?.value || 1;
              return (
                <li key={row.shopId} className="flex items-center gap-3">
                  <span className="w-5 shrink-0 text-center text-sm font-semibold tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-medium text-foreground">
                        {row.shop?.companyName ?? "—"}
                      </p>
                      <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                        {fmtMoney(row.value)}
                      </p>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-muted">
                      <div
                        className="h-1.5 rounded-full bg-primary"
                        style={{
                          width: `${Math.max(2, (row.value / max) * 100)}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {row.orders} orders · {row.retailers} retailer
                      {row.retailers === 1 ? "" : "s"}
                      {row.shop?.state
                        ? ` · ${row.shop.city ?? ""} ${row.shop.state}`
                        : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
