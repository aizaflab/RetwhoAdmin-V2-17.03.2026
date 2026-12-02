import type { SelectOption } from "@/components/ui/select/Select";

import type {
  SellerProductStatus,
  StockState,
} from "../_types/seller-product.types";

export const SELLER_TYPE_OPTIONS: SelectOption[] = [
  { value: "all", label: "All Sellers" },
  { value: "wholesaler", label: "Wholesalers" },
  { value: "retailer", label: "Retailers" },
];

export const PRODUCT_STATUS_LABELS: Record<SellerProductStatus, string> = {
  active: "Active",
  draft: "Draft",
  inactive: "Inactive",
  out_of_stock: "Out of stock",
};

export const PRODUCT_STATUS_OPTIONS: SelectOption[] = [
  { value: "all", label: "All Status" },
  ...(Object.keys(PRODUCT_STATUS_LABELS) as SellerProductStatus[]).map(
    (value) => ({ value, label: PRODUCT_STATUS_LABELS[value] }),
  ),
];

export const PRODUCT_STATUS_STYLES: Record<SellerProductStatus, string> = {
  active: "bg-success/10 text-success",
  draft: "bg-muted text-muted-foreground",
  inactive: "bg-warning/10 text-warning",
  out_of_stock: "bg-destructive/10 text-destructive",
};

export const STOCK_LABELS: Record<StockState, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  untracked: "Not tracked",
};

export const STOCK_OPTIONS: SelectOption[] = [
  { value: "all", label: "All Stock" },
  ...(Object.keys(STOCK_LABELS) as StockState[]).map((value) => ({
    value,
    label: STOCK_LABELS[value],
  })),
];

export const STOCK_STYLES: Record<StockState, string> = {
  in_stock: "text-success",
  low_stock: "text-warning",
  out_of_stock: "text-destructive",
  untracked: "text-muted-foreground",
};

export const SORT_OPTIONS: SelectOption[] = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "name:asc", label: "Name A–Z" },
  { value: "price:desc", label: "Price: high to low" },
  { value: "price:asc", label: "Price: low to high" },
  { value: "stock:asc", label: "Stock: low to high" },
];

export const fmtMoney = (value?: number | null) =>
  (value ?? 0).toLocaleString("en-US", { style: "currency", currency: "USD" });

export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}
