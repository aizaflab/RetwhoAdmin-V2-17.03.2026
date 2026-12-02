"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Ban,
  CheckCircle2,
  Edit2,
  Eye,
  MoreVertical,
  Plug,
  Store as StoreIcon,
  Trash2,
} from "lucide-react";
import { Input } from "@/components/ui";
import { Table, Column } from "@/components/ui/table/Table";
import { SimpleTooltip } from "@/components/ui/tooltip/Tooltip";
import {
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
} from "@/components/ui/dropdown/Dropdown";
import { SearchIcon } from "@/components/icons/Icons";
import DeleteModal from "@/components/ui/modal/DeleteModal";
import {
  Select,
  SelectContent,
  SelectItems,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select/Select";

import {
  fmtMoney,
  STORE_FILTER_OPTIONS,
  storeDisplayStatus,
} from "../_data/store-options";
import type { Store } from "../_types/store.types";

interface StoreListTableProps {
  stores: Store[];
  total: number;
  loading?: boolean;
  /** Search / filters / paging are server-side; this only reports changes. */
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  limit: number;
  onLimitChange: (limit: number) => void;
  onView: (store: Store) => void;
  onEdit: (store: Store) => void;
  /** Opens this store's POS Connect (shown for retailers only). */
  onPos?: (store: Store) => void;
  /** Opens the suspend / re-activate dialog. */
  onToggleSuspend: (store: Store) => void;
  onDelete: (store: Store) => Promise<void> | void;
  deleting?: boolean;
}

const ACTION_BUTTON =
  "cursor-pointer center size-8 rounded-lg border border-border bg-card text-muted-foreground transition-all duration-150";

export default function StoreListTable({
  stores,
  total,
  loading,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  page,
  onPageChange,
  limit,
  onLimitChange,
  onView,
  onEdit,
  onPos,
  onToggleSuspend,
  onDelete,
  deleting,
}: StoreListTableProps) {
  const [storeToDelete, setStoreToDelete] = useState<Store | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const columns: Column<Store>[] = [
    {
      id: "companyName",
      header: "Company & DBA",
      cell: (value, store) => (
        <div className="flex items-center gap-3">
          {store.image?.url ? (
            <Image
              src={store.image.url}
              alt={store.companyName}
              width={36}
              height={36}
              className="size-9 shrink-0 rounded-lg object-cover"
              unoptimized
            />
          ) : (
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <StoreIcon className="size-4 text-primary" />
            </div>
          )}
          <div className="min-w-0">
            <p className="line-clamp-1 text-sm font-semibold text-foreground">
              {store.companyName}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
              DBA: {store.dbaName || "—"}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "email",
      header: "Contact Info",
      cell: (value, store) => (
        <div className="flex min-w-0 flex-col">
          <span className="line-clamp-1 text-sm text-foreground">
            {store.email}
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-muted-foreground">
            {store.phoneNumber || "No phone"}
          </span>
          {store.owner?.name && (
            <span className="text-[11px] text-muted-foreground">
              Owner: {store.owner.name}
            </span>
          )}
        </div>
      ),
    },
    {
      id: "fein",
      header: "Identifications",
      className: "hidden lg:table-cell",
      cell: (value, store) => (
        <div className="flex flex-col gap-0.5 text-[11px] font-medium text-muted-foreground">
          <span>
            <span className="mr-1">FEIN:</span>
            <span className="text-foreground">{store.fein || "—"}</span>
          </span>
          <span>
            <span className="mr-1">Resale:</span>
            <span className="text-foreground">{store.resaleNumber || "—"}</span>
          </span>
        </div>
      ),
    },
    {
      id: "city",
      header: "Location",
      className: "hidden md:table-cell",
      cell: (value, store) => (
        <span className="text-[13px] text-muted-foreground">
          {[store.city, store.state].filter(Boolean).join(", ") || "—"}
        </span>
      ),
    },
    {
      id: "productCount",
      header: "Activity",
      className: "hidden xl:table-cell",
      cell: (value, store) => (
        <div className="flex flex-col text-[11px] font-medium text-muted-foreground">
          <span>
            <span className="text-foreground">{store.productCount}</span>{" "}
            products · {store.staffCount} staff
          </span>
          <span>
            <span className="text-foreground">{store.orderCount}</span> orders ·{" "}
            {fmtMoney(store.orderValue)}
          </span>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      className: "text-center",
      cell: (value, store) => {
        const display = storeDisplayStatus(store);
        const badge = (
          <span
            className={`inline-flex h-6 items-center rounded-full px-3.5 text-[11px] font-medium ${display.className}`}
          >
            {display.label}
          </span>
        );
        return store.adminStatus === "suspended" && store.adminStatusReason ? (
          <SimpleTooltip content={store.adminStatusReason} position="top">
            {badge}
          </SimpleTooltip>
        ) : (
          badge
        );
      },
    },
    {
      id: "actions" as keyof Store,
      header: "Actions",
      className: "justify-end text-right",
      cell: (value, store) => {
        const suspended = store.adminStatus === "suspended";
        return (
          <div className="relative flex items-center justify-end gap-1.5">
            <SimpleTooltip content="View Details" position="top">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onView(store);
                }}
                className={`${ACTION_BUTTON} hover:border-primary/50 hover:text-primary`}
              >
                <Eye className="size-3.5" />
              </button>
            </SimpleTooltip>

            {onPos && (
              <SimpleTooltip content="POS Connect" position="top">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onPos(store);
                  }}
                  className={`${ACTION_BUTTON} hover:border-primary/50 hover:text-primary`}
                >
                  <Plug className="size-3.5" />
                </button>
              </SimpleTooltip>
            )}

            <SimpleTooltip content="Edit Details" position="top">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(store);
                }}
                className={`${ACTION_BUTTON} hover:border-primary/50 hover:text-primary`}
              >
                <Edit2 className="size-3.5" />
              </button>
            </SimpleTooltip>

            <Dropdown
              onOpenChange={(isOpen) =>
                setOpenMenuId(isOpen ? store._id : null)
              }
            >
              <SimpleTooltip
                content="More Options"
                position="top"
                disabled={openMenuId === store._id}
              >
                <DropdownTrigger asChild showChevron={false}>
                  <button
                    className={`${ACTION_BUTTON} hover:border-primary/50 hover:text-primary`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreVertical className="size-3.5" />
                  </button>
                </DropdownTrigger>
              </SimpleTooltip>

              <DropdownMenu
                align="end"
                className="min-w-[180px] rounded-xl border p-1.5 font-medium shadow-md"
              >
                <DropdownItem
                  icon={
                    suspended ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      <Ban className="size-4" />
                    )
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSuspend(store);
                  }}
                  className={`cursor-pointer rounded-md py-2 text-[13px] ${
                    suspended ? "text-success" : "text-warning"
                  }`}
                >
                  {suspended ? "Re-activate Store" : "Suspend Store"}
                </DropdownItem>
                <DropdownItem
                  icon={<Trash2 className="size-4" />}
                  destructive
                  onClick={(e) => {
                    e.stopPropagation();
                    setStoreToDelete(store);
                  }}
                  className="cursor-pointer rounded-md py-2 text-[13px]"
                >
                  Delete Store
                </DropdownItem>
              </DropdownMenu>
            </Dropdown>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <h3 className="text-xl font-medium text-foreground">All Stores</h3>
        <div className="flex w-full items-center gap-3 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, email, FEIN, owner..."
              startIcon={
                <SearchIcon className="size-4 text-muted-foreground" />
              }
              className="h-10 w-full border-border bg-card"
            />
          </div>
          <div className="relative w-36">
            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className="h-10 rounded-md bg-card text-foreground">
                <SelectValue
                  options={STORE_FILTER_OPTIONS}
                  placeholder="All Status"
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItems options={STORE_FILTER_OPTIONS} />
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <Table<Store>
        data={stores}
        columns={columns}
        loading={loading}
        pagination
        page={page}
        setPage={onPageChange}
        limit={limit}
        setLimit={onLimitChange}
        totalData={total}
        bordered
        emptyMessage="No stores found"
        headerColor="bg-muted/60"
        tableClassName="min-w-full"
        rowClass="py-2.5"
        onRowClick={(store) => onView(store)}
      />

      <DeleteModal
        title="Delete Store?"
        text={`Delete "${storeToDelete?.companyName}"? It disappears from Retwho for its owner, staff and partners. To stop it temporarily, suspend it instead.`}
        deleteModal={!!storeToDelete}
        setDeleteModal={(open) => {
          if (!open) setStoreToDelete(null);
        }}
        selectedRow={storeToDelete}
        isLoading={deleting}
        handleDelete={async (store) => {
          if (!store) return;
          await onDelete(store);
          setStoreToDelete(null);
        }}
      />
    </div>
  );
}
