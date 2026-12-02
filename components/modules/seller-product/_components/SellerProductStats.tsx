"use client";

import { AlertTriangle, Boxes, Package, Store } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton/Skeleton";

import type { SellerProductStats as Stats } from "../_types/seller-product.types";

const EMPTY: Stats = {
  totalProducts: 0,
  wholesalerProducts: 0,
  retailerProducts: 0,
  activeProducts: 0,
  draftProducts: 0,
  outOfStock: 0,
  lowStock: 0,
  sellersWithProducts: 0,
};

export default function SellerProductStats({
  stats,
  loading,
}: {
  stats?: Stats;
  loading?: boolean;
}) {
  const s = stats ?? EMPTY;
  const stockIssues = s.outOfStock + s.lowStock;

  const cards = [
    {
      label: "Total Products",
      value: s.totalProducts,
      icon: Package,
      color: "text-primary",
      bg: "bg-primary/10",
      trend: `${s.activeProducts} active · ${s.draftProducts} draft`,
    },
    {
      label: "Wholesaler Products",
      value: s.wholesalerProducts,
      icon: Boxes,
      color: "text-info",
      bg: "bg-info/10",
      trend: `${s.retailerProducts} retailer products`,
    },
    {
      label: "Selling Stores",
      value: s.sellersWithProducts,
      icon: Store,
      color: "text-success",
      bg: "bg-success/10",
      trend: "Stores with at least one product",
    },
    {
      label: "Stock Alerts",
      value: stockIssues,
      icon: AlertTriangle,
      color: stockIssues > 0 ? "text-warning" : "text-muted-foreground",
      bg: stockIssues > 0 ? "bg-warning/10" : "bg-muted",
      trend: `${s.outOfStock} out · ${s.lowStock} running low`,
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
