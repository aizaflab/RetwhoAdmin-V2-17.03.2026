"use client";

import { useState } from "react";
import Image from "next/image";
import { Package, Store } from "lucide-react";
import { Drawer } from "@/components/ui/drawer/Drawer";

import {
  fmtMoney,
  formatDate,
  PRODUCT_STATUS_LABELS,
  PRODUCT_STATUS_STYLES,
  STOCK_LABELS,
  STOCK_STYLES,
} from "../_data/seller-product-options";
import type { SellerProduct } from "../_types/seller-product.types";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/30 p-3">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="text-sm wrap-break-word text-foreground">{value}</span>
    </div>
  );
}

/** A store's product, read-only — the store owns it, the admin only looks. */
export default function SellerProductViewDrawer({
  product,
  onClose,
}: {
  product: SellerProduct | null;
  onClose: () => void;
}) {
  const [last, setLast] = useState(product);
  if (product && product !== last) setLast(product);
  const shown = product ?? last;

  const tiers = shown?.priceTiers
    ? Object.entries(shown.priceTiers)
        .filter(([key]) => /^tier\d$/.test(key))
        .sort(([a], [b]) => a.localeCompare(b))
    : [];

  return (
    <Drawer
      open={!!product}
      onClose={onClose}
      size="lg"
      title="Product Details"
      description="Read-only — managed by the store that lists it."
    >
      {shown && (
        <div className="space-y-5">
          <div className="flex items-center gap-4 rounded-xl border border-border bg-linear-to-r from-primary/5 to-transparent p-4">
            {shown.image?.url ? (
              <Image
                src={shown.image.url}
                alt={shown.name}
                width={64}
                height={64}
                className="size-16 shrink-0 rounded-xl border border-border object-cover"
                unoptimized
              />
            ) : (
              <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-muted">
                <Package className="size-6 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-foreground">
                {shown.name}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Store className="size-3.5" />
                {shown.shop?.companyName ?? "—"}
                <span className="capitalize">· {shown.sellerType}</span>
              </p>
            </div>
            <span
              className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${
                PRODUCT_STATUS_STYLES[shown.status] ??
                PRODUCT_STATUS_STYLES.draft
              }`}
            >
              {PRODUCT_STATUS_LABELS[shown.status] ?? shown.status}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Row label="Selling price" value={fmtMoney(shown.price)} />
            <Row label="Cost price" value={fmtMoney(shown.costPrice)} />
            <Row
              label="Stock available"
              value={
                <span>
                  {shown.stock ?? "—"} {shown.unit ?? ""}{" "}
                  <span
                    className={`text-xs font-medium ${STOCK_STYLES[shown.stockState]}`}
                  >
                    ({STOCK_LABELS[shown.stockState]})
                  </span>
                </span>
              }
            />
            <Row
              label="Reserved · Low-stock alert"
              value={`${shown.reservedStock} · ${shown.lowStockAlert}`}
            />
            <Row label="UPC" value={shown.upc || "—"} />
            <Row label="Case UPC" value={shown.caseUpc || "—"} />
            <Row label="SKU" value={shown.sku || "—"} />
            <Row label="Department" value={shown.departmentName || "—"} />
            <Row
              label="Packaging"
              value={
                shown.unit
                  ? `${shown.unit}${shown.qtyPerCase ? ` · ${shown.qtyPerCase} per case` : ""}`
                  : "—"
              }
            />
            <Row label="Expires" value={formatDate(shown.expirationDate)} />
            <Row label="Listed" value={formatDate(shown.createdAt)} />
            <Row label="Last updated" value={formatDate(shown.updatedAt)} />
          </div>

          {tiers.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-foreground">
                Price tiers
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {tiers.map(([tier, value]) => (
                  <div
                    key={tier}
                    className="rounded-lg border border-border p-2 text-center"
                  >
                    <p className="text-[10px] uppercase text-muted-foreground">
                      {tier.replace("tier", "Tier ")}
                    </p>
                    <p className="text-sm font-semibold tabular-nums">
                      {fmtMoney(value?.prices)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!!shown.tags?.length && (
            <div className="flex flex-wrap gap-1.5">
              {shown.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
