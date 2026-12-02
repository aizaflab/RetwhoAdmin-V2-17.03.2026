"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Store as StoreIcon } from "lucide-react";
import {
  useCurrentAccess,
  PermissionGuard,
} from "@/components/modules/access-control";
import { PERMISSIONS } from "@/components/modules/access-control/_config/permission";
import {
  useDeleteStoreMutation,
  useGetStoreStatsQuery,
  useGetStoresQuery,
  useUpdateStoreAdminStatusMutation,
  useUpdateStoreMutation,
} from "@/featured/store/storeApiSlice";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getApiErrorMessage } from "@/lib/apiError";

import { STORE_TYPE_LABELS } from "../_data/store-options";
import type {
  Store,
  StoreAdminStatusPayload,
  StoreListQuery,
  StoreType,
  StoreUpdatePayload,
} from "../_types/store.types";
import StoreEditDialog from "./StoreEditDialog";
import StoreListTable from "./StoreListTable";
import StoreStats from "./StoreStats";
import StoreStatusDialog from "./StoreStatusDialog";
import StoreViewDrawer from "./StoreViewDrawer";

/** The status filter's choice, as the API's two separate fields. */
const FILTER_QUERY: Record<string, Partial<StoreListQuery>> = {
  all: {},
  active: { status: "active", adminStatus: "active" },
  inactive: { status: "inactive", adminStatus: "active" },
  suspended: { adminStatus: "suspended" },
};

/**
 * One page for both kinds of store — the Wholesaler and Retailer routes only
 * differ in `businessType`. Live data from `/shop`, with edit, suspend /
 * re-activate and delete.
 */
export default function StoreManagePage({
  businessType,
}: {
  businessType: StoreType;
}) {
  const user = useCurrentAccess();
  const router = useRouter();
  const labels = STORE_TYPE_LABELS[businessType];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [viewId, setViewId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Store | null>(null);
  const [toggling, setToggling] = useState<Store | null>(null);

  const debouncedSearch = useDebouncedValue(search);

  const listQuery: StoreListQuery = {
    businessType,
    page,
    limit,
    ...(debouncedSearch.trim() ? { searchTerm: debouncedSearch.trim() } : {}),
    ...(FILTER_QUERY[statusFilter] ?? {}),
  };

  const { data: list, isLoading, isFetching } = useGetStoresQuery(listQuery);
  const { data: stats, isLoading: statsLoading } =
    useGetStoreStatsQuery(businessType);

  const [updateStore, { isLoading: updating }] = useUpdateStoreMutation();
  const [updateAdminStatus, { isLoading: togglingStatus }] =
    useUpdateStoreAdminStatusMutation();
  const [deleteStore, { isLoading: deleting }] = useDeleteStoreMutation();

  const stores = list?.stores ?? [];

  const handleUpdate = async (id: string, data: StoreUpdatePayload) => {
    try {
      await updateStore({ id, data }).unwrap();
      toast.success("Store updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not update the store."));
      throw error;
    }
  };

  const handleAdminStatus = async (
    id: string,
    data: StoreAdminStatusPayload,
  ) => {
    try {
      const result = await updateAdminStatus({ id, data }).unwrap();
      toast.success(result?.message ?? "Store status updated");
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Could not change the store status."),
      );
      throw error;
    }
  };

  const handleDelete = async (store: Store) => {
    try {
      await deleteStore(store._id).unwrap();
      toast.success(`"${store.companyName}" deleted`);
      if (stores.length === 1 && page > 1) setPage(page - 1);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not delete the store."));
    }
  };

  const resetPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  return (
    <PermissionGuard
      user={user}
      permissions={[
        businessType === "wholesaler"
          ? PERMISSIONS.WHOLESALER_LIST
          : PERMISSIONS.RETAILER_LIST,
      ]}
      fallback={
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10">
            <StoreIcon className="size-8 text-destructive" />
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold text-foreground">
              Access Denied
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              You do not have permission to view {labels.many.toLowerCase()}.
            </p>
          </div>
        </div>
      }
    >
      <div className="min-h-[calc(100dvh-93px)] rounded-lg border border-border bg-card p-3 text-card-foreground sm:min-h-[calc(100dvh-109px)] sm:p-5">
        <div className="mb-5">
          <h1 className="text-xl font-medium sm:text-2xl">{labels.many}</h1>
          <p className="text-sm text-muted-foreground">
            Every {labels.one.toLowerCase()} store on Retwho — edit its details,
            or suspend it to stop it from being used.
          </p>
        </div>

        <StoreStats stats={stats} loading={statsLoading} label={labels.many} />

        <div className="rounded-xl border border-border bg-card p-3 sm:p-5">
          <StoreListTable
            stores={stores}
            total={list?.meta?.total ?? 0}
            loading={isLoading || isFetching}
            search={search}
            onSearchChange={resetPage(setSearch)}
            statusFilter={statusFilter}
            onStatusFilterChange={resetPage(setStatusFilter)}
            page={page}
            onPageChange={setPage}
            limit={limit}
            onLimitChange={resetPage(setLimit)}
            onView={(store) => setViewId(store._id)}
            onEdit={setEditing}
            onPos={
              businessType === "retailer"
                ? (store) => router.push(`/user/retailer-pos?shop=${store._id}`)
                : undefined
            }
            onToggleSuspend={setToggling}
            onDelete={handleDelete}
            deleting={deleting}
          />
        </div>

        <StoreViewDrawer
          storeId={viewId}
          onClose={() => setViewId(null)}
          onEdit={(store) => setEditing(store)}
          onToggleSuspend={(store) => setToggling(store)}
        />

        <StoreEditDialog
          store={editing}
          onClose={() => setEditing(null)}
          onSubmit={handleUpdate}
          saving={updating}
        />

        <StoreStatusDialog
          store={toggling}
          onClose={() => setToggling(null)}
          onSubmit={handleAdminStatus}
          saving={togglingStatus}
        />
      </div>
    </PermissionGuard>
  );
}
