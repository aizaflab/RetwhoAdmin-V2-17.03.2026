"use client";

import { useState } from "react";
import { Package } from "lucide-react";
import {
  useCurrentAccess,
  PermissionGuard,
} from "@/components/modules/access-control";
import { PERMISSIONS } from "@/components/modules/access-control/_config/permission";
import {
  SellerProductStats,
  SellerProductTable,
  SellerProductViewDrawer,
} from "@/components/modules/seller-product";
import type {
  SellerProduct,
  SellerProductQuery,
} from "@/components/modules/seller-product";
import type { SellerProductFilters } from "@/components/modules/seller-product/_components/SellerProductTable";
import {
  useGetSellerProductStatsQuery,
  useGetSellerProductsQuery,
} from "@/featured/seller-product/sellerProductApiSlice";
import { useGetStoreOptionsQuery } from "@/featured/store/storeApiSlice";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

const DEFAULT_FILTERS: SellerProductFilters = {
  search: "",
  sellerType: "all",
  shopId: "",
  status: "all",
  stockState: "all",
  sort: "createdAt:desc",
};

/**
 * Every product the stores on Retwho have listed — wholesalers and retailers
 * together, read-only. The admin's own catalogue is Manage Product.
 */
export default function SellerProductsPage() {
  const user = useCurrentAccess();

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [viewing, setViewing] = useState<SellerProduct | null>(null);

  const debouncedSearch = useDebouncedValue(filters.search);
  const [sortBy, sortOrder] = filters.sort.split(":") as [
    string,
    "asc" | "desc",
  ];

  const query: SellerProductQuery = {
    page,
    limit,
    sortBy,
    sortOrder,
    ...(debouncedSearch.trim() ? { searchTerm: debouncedSearch.trim() } : {}),
    ...(filters.sellerType !== "all"
      ? { sellerType: filters.sellerType as SellerProductQuery["sellerType"] }
      : {}),
    ...(filters.shopId ? { shopId: filters.shopId } : {}),
    ...(filters.status !== "all"
      ? { status: filters.status as SellerProductQuery["status"] }
      : {}),
    ...(filters.stockState !== "all"
      ? { stockState: filters.stockState as SellerProductQuery["stockState"] }
      : {}),
  };

  const { data, isLoading, isFetching } = useGetSellerProductsQuery(query);
  const { data: stats, isLoading: statsLoading } =
    useGetSellerProductStatsQuery(undefined);

  // The store filter follows the seller-type filter, and lists every store —
  // suspended ones too, so their products stay findable.
  const { data: stores, isLoading: storesLoading } = useGetStoreOptionsQuery({
    businessType:
      filters.sellerType === "all"
        ? "all"
        : (filters.sellerType as "wholesaler" | "retailer"),
    all: true,
  });
  const storeOptions = (stores ?? [])
    .filter((store) => store.businessType !== ("restaurant" as never))
    .map((store) => ({
      value: String(store.value),
      label: `${store.label} (${store.businessType})`,
    }));

  const handleFilterChange = <K extends keyof SellerProductFilters>(
    key: K,
    value: SellerProductFilters[K],
  ) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      // A store picked under one seller type may not exist under another.
      ...(key === "sellerType" ? { shopId: "" } : {}),
    }));
    setPage(1);
  };

  return (
    <PermissionGuard
      user={user}
      permissions={[PERMISSIONS.PRODUCT_SELLER_LIST]}
      fallback={
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10">
            <Package className="size-8 text-destructive" />
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold text-foreground">
              Access Denied
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              You do not have permission to view seller products.
            </p>
          </div>
        </div>
      }
    >
      <div className="min-h-[calc(100dvh-93px)] rounded-lg border border-border bg-card p-3 text-card-foreground sm:min-h-[calc(100dvh-109px)] sm:p-5">
        <div className="mb-5">
          <h1 className="text-xl font-medium sm:text-2xl">Sellers Product</h1>
          <p className="text-sm text-muted-foreground">
            Every product listed by wholesalers and retailers on Retwho. View
            only — each store manages its own catalogue.
          </p>
        </div>

        <SellerProductStats stats={stats} loading={statsLoading} />

        <div className="rounded-xl border border-border bg-card p-3 sm:p-5">
          <SellerProductTable
            products={data?.products ?? []}
            total={data?.meta?.total ?? 0}
            loading={isLoading || isFetching}
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={() => {
              setFilters(DEFAULT_FILTERS);
              setPage(1);
            }}
            storeOptions={storeOptions}
            storesLoading={storesLoading}
            page={page}
            onPageChange={setPage}
            limit={limit}
            onLimitChange={(value) => {
              setLimit(value);
              setPage(1);
            }}
            onView={setViewing}
          />
        </div>

        <SellerProductViewDrawer
          product={viewing}
          onClose={() => setViewing(null)}
        />
      </div>
    </PermissionGuard>
  );
}
