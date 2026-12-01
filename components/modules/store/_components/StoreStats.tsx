"use client";

import { Ban, PackageCheck, Store, StoreIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton/Skeleton";

import type { StoreStats as StoreStatsData } from "../_types/store.types";

interface StoreStatsProps {
  /** `GET /shop/stats` — every store of the type, not just this page. */
  stats?: StoreStatsData;
  loading?: boolean;
  /** "Wholesalers" / "Retailers" */
  label: string;
}

const EMPTY: StoreStatsData = {
  totalStores: 0,
  activeStores: 0,
  inactiveStores: 0,
  suspendedStores: 0,
  newThisMonth: 0,
  storesWithProducts: 0,
};

export default function StoreStats({ stats, loading, label }: StoreStatsProps) {
  const s = stats ?? EMPTY;
  const withoutProducts = s.totalStores - s.storesWithProducts;

  const cards = [
    {
      label: `Total ${label}`,
      value: s.totalStores,
      icon: Store,
      color: "text-primary",
      bg: "bg-primary/10",
      trend: `${s.newThisMonth} joined this month`,
    },
    {
      label: "Active",
      value: s.activeStores,
      icon: StoreIcon,
      color: "text-success",
      bg: "bg-success/10",
      trend: `${s.inactiveStores} inactive by their owner`,
    },
    {
      // The number to keep an eye on: stores signed up but not selling yet.
      label: "With Products",
      value: s.storesWithProducts,
      icon: PackageCheck,
      color: withoutProducts > 0 ? "text-warning" : "text-success",
      bg: withoutProducts > 0 ? "bg-warning/10" : "bg-success/10",
      trend: `${withoutProducts} still have no products`,
    },
    {
      label: "Suspended",
      value: s.suspendedStores,
      icon: Ban,
      color:
        s.suspendedStores > 0 ? "text-destructive" : "text-muted-foreground",
      bg: s.suspendedStores > 0 ? "bg-destructive/10" : "bg-muted",
      trend: "Switched off by Retwho",
    },
  ];

  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="relative rounded-xl border border-border bg-card p-3 sm:p-5"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {card.label}
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-7 w-12" />
              ) : (
                <h3 className="poppins mt-1.5 text-2xl font-semibold tabular-nums text-foreground">
                  {card.value}
                </h3>
              )}
            </div>
            <div className={`rounded-lg p-2.5 ${card.bg}`}>
              <card.icon className={`size-4 ${card.color}`} />
            </div>
          </div>
          <p className="mt-3 text-xs font-medium text-muted-foreground">
            {card.trend}
          </p>
        </div>
      ))}
    </div>
  );
}
