"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Link2,
  Store,
  Unplug,
} from "lucide-react";

import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui";
import { Button } from "@/components/ui/button/Button";
import { Column, Table } from "@/components/ui/table/Table";
import { SearchIcon } from "@/components/icons/Icons";
import { useGetRetailerPosOverviewQuery } from "@/featured/retailer-pos/retailerPosApiSlice";

import type { PosState, RetailerPosRow } from "../_types/retailer-pos.types";
import { SYNC_MODE_META } from "../_data/syncdesk-modes";
import PosMainSwitch from "./PosMainSwitch";
import { describeWindow } from "./reportWindow";
import SyncDeskMainSwitch from "./SyncDeskMainSwitch";

type Filter = PosState | "all";

const STATE_META: Record<
  PosState,
  { label: string; hint: string; badge: string; tile: string }
> = {
  connected: {
    label: "Connected",
    hint: "Has its own POS and the POS accepted it",
    badge: "bg-success/10 text-success",
    tile: "text-success",
  },
  attention: {
    label: "Needs attention",
    hint: "Has its own POS, but it is not connected now",
    badge: "bg-destructive/10 text-destructive",
    tile: "text-destructive",
  },
  shared: {
    label: "Shared default POS",
    hint: "No POS of its own: reads the server's default panel",
    badge: "bg-warning/10 text-warning",
    tile: "text-warning",
  },
  none: {
    label: "No POS",
    hint: "Nothing connected, nothing to read",
    badge: "bg-muted text-muted-foreground",
    tile: "text-muted-foreground",
  },
};

const TILES: { key: Filter; label: string; icon: typeof Store }[] = [
  { key: "all", label: "All retailers", icon: Store },
  { key: "connected", label: "Connected", icon: CheckCircle2 },
  { key: "attention", label: "Needs attention", icon: AlertTriangle },
  { key: "shared", label: "Shared default POS", icon: Link2 },
  { key: "none", label: "No POS", icon: Unplug },
];

const when = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

interface RetailerPosOverviewProps {
  onOpen: (shopId: string) => void;
}

/**
 * Which retailers are connected to a POS: a count for each state across every
 * retailer (the counts are also the filter), and a table of the retailers with
 * where each one stands. Opening a row opens that retailer's POS.
 */
export default function RetailerPosOverview({
  onOpen,
}: RetailerPosOverviewProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debounced = useDebouncedValue(search);

  const { data, isLoading, isFetching } = useGetRetailerPosOverviewQuery(
    {
      page,
      limit,
      status: filter,
      ...(debounced.trim() ? { searchTerm: debounced.trim() } : {}),
    },
    // Looked at again now and then, so a connect that just finished shows up
    { pollingInterval: 15000 },
  );

  const summary = data?.summary;
  const columns: Column<RetailerPosRow>[] = [
    {
      id: "companyName",
      header: "Retailer",
      cell: (_value, row) => (
        <div className="min-w-0">
          <p className="line-clamp-1 text-sm font-semibold text-foreground">
            {row.companyName}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {[row.city, row.state].filter(Boolean).join(", ") ||
              row.email ||
              "—"}
          </p>
        </div>
      ),
    },
    {
      id: "posState",
      header: "POS",
      cell: (_value, row) => {
        const meta = STATE_META[row.posState];

        return (
          <div className="flex flex-col items-start gap-0.5">
            <span
              title={meta.hint}
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-medium",
                meta.badge,
              )}
            >
              {meta.label}
            </span>
            {row.posName && (
              <span className="text-[11px] text-muted-foreground">
                {row.posName}
              </span>
            )}
          </div>
        );
      },
    },
    {
      id: "syncDesk" as keyof RetailerPosRow,
      header: "SyncDesk",
      className: "hidden md:table-cell",
      cell: (_value, row) =>
        row.syncDesk ? (
          <div className="flex flex-col items-start gap-0.5">
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-medium",
                SYNC_MODE_META[row.syncDesk.mode].badge,
              )}
            >
              {SYNC_MODE_META[row.syncDesk.mode].label}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {row.syncDesk.source === "shop" ? "its own choice" : "all stores"}
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      id: "lastConnectedAt",
      header: "Connected",
      className: "hidden md:table-cell",
      cell: (_value, row) => (
        <span className="text-xs text-muted-foreground">
          {row.posState === "connected" || row.posState === "attention"
            ? when(row.lastConnectedAt)
            : "—"}
        </span>
      ),
    },
    {
      id: "reports",
      header: "Reports saved",
      className: "hidden lg:table-cell",
      cell: (_value, row) => {
        if (!row.reports) {
          return <span className="text-xs text-muted-foreground">—</span>;
        }

        return (
          <div className="text-xs">
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {row.reports.done}/{row.reports.total}
            </span>{" "}
            <span className="text-muted-foreground">
              {row.reports.status === "running"
                ? "reading…"
                : row.reports.status === "failed"
                  ? "failed"
                  : describeWindow(row.window)}
            </span>
          </div>
        );
      },
    },
    {
      id: "actions" as keyof RetailerPosRow,
      header: "",
      className: "justify-end text-right",
      cell: (_value, row) => (
        <Button
          size="sm"
          variant={row.posState === "connected" ? "outline" : "default"}
          onClick={(e) => {
            e.stopPropagation();
            onOpen(row.shopId);
          }}
        >
          {row.posState === "connected" ? "Manage" : "Connect"}
        </Button>
      ),
    },
  ];

  return (
    <div>
      {/* The counts, which are also the filter */}
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {TILES.map(({ key, label, icon: Icon }) => {
          const value =
            key === "all" ? summary?.total : summary?.[key as PosState];
          const active = filter === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setFilter(key);
                setPage(1);
              }}
              aria-pressed={active}
              className={cn(
                "cursor-pointer rounded-xl border p-3 text-left transition-colors",
                active
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary/40",
              )}
            >
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon
                  className={cn(
                    "size-3.5",
                    key !== "all" && STATE_META[key as PosState].tile,
                  )}
                />
                {label}
              </span>
              <span className="mt-1 block font-mono text-2xl font-semibold text-foreground tabular-nums">
                {value ?? "–"}
              </span>
              {key === "connected" && summary && summary.total > 0 && (
                <span className="text-[11px] text-muted-foreground">
                  of {summary.total} retailers
                </span>
              )}
            </button>
          );
        })}
      </div>

      {summary && summary.shared > 0 && (
        <p className="mb-4 flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs text-foreground">
          <Link2 className="mt-0.5 size-3.5 shrink-0 text-warning" />
          {summary.shared} retailer{summary.shared === 1 ? "" : "s"} read the
          server&apos;s shared default POS panel because they have no POS of
          their own. They are not connected to their own POS. Connect each one
          with its own license key.
        </p>
      )}

      <div className="mb-4">
        <PosMainSwitch />
      </div>

      <div className="mb-4">
        <SyncDeskMainSwitch />
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-base font-medium text-foreground">
          {filter === "all" ? "All retailers" : STATE_META[filter].label}
        </h3>
        <div className="relative w-full sm:w-64">
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search retailers"
            startIcon={<SearchIcon className="size-4" />}
            className="bg-transparent"
          />
        </div>
      </div>

      <Table<RetailerPosRow>
        data={data?.rows ?? []}
        columns={columns}
        loading={isLoading || isFetching}
        pagination
        page={page}
        setPage={setPage}
        limit={limit}
        setLimit={(value) => {
          setLimit(value);
          setPage(1);
        }}
        totalData={data?.meta.total ?? 0}
        bordered
        emptyMessage="No retailers found"
        headerColor="bg-muted/60"
        tableClassName="min-w-full"
        rowClass="py-2.5"
        onRowClick={(row) => onOpen(row.shopId)}
      />
    </div>
  );
}
