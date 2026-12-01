"use client";

import Link from "next/link";
import {
  Ban,
  DollarSign,
  Inbox,
  Minus,
  Package,
  Percent,
  ShoppingCart,
  Store,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton/Skeleton";

import {
  fmtCompactMoney,
  fmtMoney,
  fmtNumber,
} from "../_data/dashboard-format";
import type { DashboardOverview } from "../_types/dashboard.types";

/** "+12.5%" with an arrow — the icon and sign carry it, not just the colour. */
function Change({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
        new
      </span>
    );
  }
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus;
  const tone =
    value > 0
      ? "bg-success/10 text-success"
      : value < 0
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${tone}`}
    >
      <Icon className="size-3" />
      {value > 0 ? "+" : ""}
      {value}%
    </span>
  );
}

interface Card {
  label: string;
  value: string;
  icon: React.ElementType;
  tone: string;
  change?: number | null;
  footer: string;
  href?: string;
}

function StatCard({ card, loading }: { card: Card; loading?: boolean }) {
  const body = (
    <div className="h-full rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/30 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            {card.label}
          </p>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-20" />
          ) : (
            <h3 className="poppins mt-1.5 truncate text-2xl font-semibold tabular-nums text-foreground">
              {card.value}
            </h3>
          )}
        </div>
        <div className={`shrink-0 rounded-lg p-2.5 ${card.tone}`}>
          <card.icon className="size-4" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {card.change !== undefined && !loading && (
          <Change value={card.change} />
        )}
        <span className="truncate">{card.footer}</span>
      </div>
    </div>
  );
  return card.href ? (
    <Link href={card.href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

/**
 * Two rows: the period's money and orders first (what moved), then the size
 * of the platform (what stands). Changes compare with the period just before.
 */
export default function DashboardStats({
  data,
  loading,
}: {
  data?: DashboardOverview;
  loading?: boolean;
}) {
  const days = data?.range.days ?? 30;
  const vs = `vs previous ${days} days`;

  const primary: Card[] = [
    {
      label: "Order Value",
      value: fmtMoney(data?.orders.value),
      icon: DollarSign,
      tone: "bg-primary/10 text-primary",
      change: data?.orders.valueChange,
      footer: `avg ${fmtMoney(data?.orders.averageValue)} · ${vs}`,
    },
    {
      label: "Orders",
      value: fmtNumber(data?.orders.count),
      icon: ShoppingCart,
      tone: "bg-info/10 text-info",
      change: data?.orders.countChange,
      footer: `${data?.orders.delivered ?? 0} delivered · ${data?.orders.open ?? 0} open`,
    },
    {
      label: "Commission Earned",
      value: fmtMoney(data?.commission.earned),
      icon: Percent,
      tone: "bg-success/10 text-success",
      change: data?.commission.change,
      footer: `${fmtCompactMoney(data?.commission.outstanding)} still owed`,
      href: "/setting/commission/collection",
    },
    {
      label: "New Stores",
      value: fmtNumber(data?.stores.newInRange),
      icon: Store,
      tone: "bg-warning/10 text-warning",
      change: data?.stores.change,
      footer: `${data?.users.newInRange ?? 0} new user accounts`,
    },
  ];

  const secondary: Card[] = [
    {
      label: "Stores",
      value: fmtNumber(data?.stores.total),
      icon: Store,
      tone: "bg-primary/10 text-primary",
      footer: `${data?.stores.wholesalers ?? 0} wholesalers · ${data?.stores.retailers ?? 0} retailers`,
      href: "/user/wholesaler",
    },
    {
      label: "Products Listed",
      value: fmtNumber(data?.products.total),
      icon: Package,
      tone: "bg-info/10 text-info",
      footer: `${fmtNumber(data?.products.wholesaler)} wholesale · ${fmtNumber(data?.products.retailer)} retail`,
      href: "/product/sellers",
    },
    {
      label: "Users",
      value: fmtNumber(data?.users.total),
      icon: Users,
      tone: "bg-success/10 text-success",
      footer: `${data?.users.active ?? 0} active accounts`,
      href: "/users/manage",
    },
    {
      label: "Needs Attention",
      value: fmtNumber(
        (data?.stores.suspended ?? 0) + (data?.inbox.newContacts ?? 0),
      ),
      icon: (data?.stores.suspended ?? 0) > 0 ? Ban : Inbox,
      tone:
        (data?.stores.suspended ?? 0) + (data?.inbox.newContacts ?? 0) > 0
          ? "bg-destructive/10 text-destructive"
          : "bg-muted text-muted-foreground",
      footer: `${data?.stores.suspended ?? 0} suspended · ${data?.inbox.newContacts ?? 0} new messages`,
      href: "/setting/contact-messages",
    },
  ];

  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        {primary.map((card) => (
          <StatCard key={card.label} card={card} loading={loading} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        {secondary.map((card) => (
          <StatCard key={card.label} card={card} loading={loading} />
        ))}
      </div>
    </div>
  );
}
