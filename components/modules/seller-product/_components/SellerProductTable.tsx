"use client";

import Image from "next/image";
import { Eye, Package, RotateCcw, Store } from "lucide-react";
import { Input, SimpleSelect } from "@/components/ui";
import { Table, Column } from "@/components/ui/table/Table";
import { SimpleTooltip } from "@/components/ui/tooltip/Tooltip";
import { SearchSelect } from "@/components/ui/select/SearchSelect";
import { SearchIcon } from "@/components/icons/Icons";

import {
  fmtMoney,
  PRODUCT_STATUS_LABELS,
  PRODUCT_STATUS_OPTIONS,
  PRODUCT_STATUS_STYLES,
  SELLER_TYPE_OPTIONS,
  SORT_OPTIONS,
  STOCK_LABELS,
  STOCK_OPTIONS,
  STOCK_STYLES,
} from "../_data/seller-product-options";
import type { SellerProduct } from "../_types/seller-product.types";

export interface SellerProductFilters {
  search: string;
  sellerType: string;
  shopId: string;
  status: string;
  stockState: string;
  sort: string;
}

interface SellerProductTableProps {
  products: SellerProduct[];
  total: number;
  loading?: boolean;
  filters: SellerProductFilters;
  onFilterChange: <K extends keyof SellerProductFilters>(
    key: K,
    value: SellerProductFilters[K],
  ) => void;
  onReset: () => void;
  /** Stores for the store filter, `{ label, value }`. */
  storeOptions: { label: string; value: string }[];
  storesLoading?: boolean;
  page: number;
  onPageChange: (page: number) => void;
  limit: number;
  onLimitChange: (limit: number) => void;
  onView: (product: SellerProduct) => void;
}

const ACTION_BUTTON =
  "cursor-pointer center size-8 rounded-lg border border-border bg-card text-muted-foreground transition-all duration-150";

export default function SellerProductTable({
  products,
  total,
  loading,
  filters,
  onFilterChange,
  onReset,
  storeOptions,
  storesLoading,
  page,
  onPageChange,
  limit,
  onLimitChange,
  onView,
}: SellerProductTableProps) {
  const isFiltered =
    !!filters.search ||
    filters.sellerType !== "all" ||
    !!filters.shopId ||
    filters.status !== "all" ||
    filters.stockState !== "all";

  const columns: Column<SellerProduct>[] = [
    {
      id: "name",
      header: "Product",
      cell: (value, product) => (
        <div className="flex items-center gap-3">
          {product.image?.url ? (
            <Image
              src={product.image.url}
              alt={product.name}
              width={40}
              height={40}
              className="size-10 shrink-0 rounded-lg border border-border object-cover"
              unoptimized
            />
          ) : (
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Package className="size-4 text-muted-foreground" />
            </div>
          )}
          {/* Cells are `nowrap`, so long text is held to a fixed width and
              ends in "…" — the full value is in the hover title. */}
          <div className="w-55 min-w-0">
            <p
              className="truncate text-sm font-semibold text-foreground"
              title={product.name}
            >
              {product.name}
            </p>
            {(() => {
              const codes =
                [
                  product.upc && `UPC ${product.upc}`,
                  product.sku && `SKU ${product.sku}`,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—";
              return (
                <p
                  className="truncate text-[11px] text-muted-foreground"
                  title={codes}
                >
                  {codes}
                </p>
              );
            })()}
          </div>
        </div>
      ),
    },
    {
      id: "shop",
      header: "Seller",
      cell: (value, product) => (
        <div className="w-42.5 min-w-0">
          <p className="flex min-w-0 items-center gap-1.5 text-sm text-foreground">
            <Store className="size-3.5 shrink-0 text-muted-foreground" />
            <span
              className="min-w-0 truncate"
              title={product.shop?.companyName}
            >
              {product.shop?.companyName ?? "—"}
            </span>
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px]">
            <span
              className={`rounded px-1.5 py-0.5 font-medium capitalize ${
                product.sellerType === "wholesaler"
                  ? "bg-info/10 text-info"
                  : "bg-primary/10 text-primary"
              }`}
            >
              {product.sellerType}
            </span>
            {product.shop?.adminStatus === "suspended" && (
              <span className="rounded bg-destructive/10 px-1.5 py-0.5 font-medium text-destructive">
                suspended
              </span>
            )}
          </p>
        </div>
      ),
    },
    {
      id: "departmentName",
      header: "Department",
      className: "hidden xl:table-cell",
      cell: (value, product) => (
        <p
          className="w-35 truncate text-sm text-muted-foreground"
          title={product.departmentName || undefined}
        >
          {product.departmentName || "—"}
        </p>
      ),
    },
    {
      id: "price",
      header: "Price",
      cell: (value, product) => (
        <div className="tabular-nums">
          <p className="text-sm font-semibold text-foreground">
            {fmtMoney(product.price)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Cost {fmtMoney(product.costPrice)}
            {product.sellerType === "wholesaler" ? " · tier 1" : ""}
          </p>
        </div>
      ),
    },
    {
      id: "stock",
      header: "Stock",
      className: "hidden md:table-cell",
      cell: (value, product) => (
        <div>
          <p className="text-sm tabular-nums text-foreground">
            {product.stock ?? "—"}
            {product.unit ? (
              <span className="ml-1 text-[11px] text-muted-foreground">
                {product.unit}
              </span>
            ) : null}
          </p>
          <p
            className={`text-[11px] font-medium ${STOCK_STYLES[product.stockState]}`}
          >
            {STOCK_LABELS[product.stockState]}
          </p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      className: "text-center",
      cell: (value, product) => (
        <span
          className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold ${
            PRODUCT_STATUS_STYLES[product.status] ?? PRODUCT_STATUS_STYLES.draft
          }`}
        >
          {PRODUCT_STATUS_LABELS[product.status] ?? product.status}
        </span>
      ),
    },
    {
      id: "actions" as keyof SellerProduct,
      header: "Actions",
      className: "justify-end text-right",
      cell: (value, product) => (
        <div className="flex justify-end">
          <SimpleTooltip content="View" position="top">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onView(product);
              }}
              className={`${ACTION_BUTTON} hover:border-primary/50 hover:text-primary`}
            >
              <Eye className="size-3.5" />
            </button>
          </SimpleTooltip>
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-5 space-y-3">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <h3 className="text-xl font-medium text-foreground">
            All Seller Products
          </h3>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Input
                type="text"
                value={filters.search}
                onChange={(e) => onFilterChange("search", e.target.value)}
                placeholder="Search name, UPC, SKU, store..."
                startIcon={
                  <SearchIcon className="size-4 text-muted-foreground" />
                }
                className="h-10 w-full border-border bg-card"
              />
            </div>
            {isFiltered && (
              <SimpleTooltip content="Clear filters" position="top">
                <button
                  onClick={onReset}
                  className={`${ACTION_BUTTON} h-10 w-10 hover:border-primary/50 hover:text-primary`}
                >
                  <RotateCcw className="size-4" />
                </button>
              </SimpleTooltip>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
          <SimpleSelect
            options={SELLER_TYPE_OPTIONS}
            value={filters.sellerType}
            onChange={(value) => onFilterChange("sellerType", value)}
            className="h-10 rounded-md bg-card"
          />
          <SearchSelect
            // Only reads `value` on mount — keyed so a reset or a fresh
            // option list shows the right label.
            key={`${filters.shopId}|${storeOptions.length}`}
            fullWidth
            className="w-full"
            options={[{ value: "", label: "All Stores" }, ...storeOptions]}
            value={filters.shopId}
            placeholder={storesLoading ? "Loading stores…" : "All Stores"}
            searchPlaceholder="Search stores..."
            onValueChange={(value) => onFilterChange("shopId", value)}
          />
          <SimpleSelect
            options={PRODUCT_STATUS_OPTIONS}
            value={filters.status}
            onChange={(value) => onFilterChange("status", value)}
            className="h-10 rounded-md bg-card"
          />
          <SimpleSelect
            options={STOCK_OPTIONS}
            value={filters.stockState}
            onChange={(value) => onFilterChange("stockState", value)}
            className="h-10 rounded-md bg-card"
          />
          <SimpleSelect
            options={SORT_OPTIONS}
            value={filters.sort}
            onChange={(value) => onFilterChange("sort", value)}
            className="h-10 rounded-md bg-card"
          />
        </div>
      </div>

      <Table<SellerProduct>
        data={products}
        columns={columns}
        loading={loading}
        pagination
        page={page}
        setPage={onPageChange}
        limit={limit}
        setLimit={onLimitChange}
        totalData={total}
        bordered
        emptyMessage="No products found"
        emptyDescription={
          isFiltered
            ? "Nothing matches these filters."
            : "Products listed by wholesalers and retailers show up here."
        }
        headerColor="bg-muted/60"
        tableClassName="min-w-full"
        onRowClick={(product) => onView(product)}
      />
    </div>
  );
}
