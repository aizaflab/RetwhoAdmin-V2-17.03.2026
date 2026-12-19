"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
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

/**
 * One count card: `badge` is the soft tint of its share-of-all badge,
 * `caption` the line under the number.
 */
const TILES: {
  key: Filter;
  label: string;
  caption: string;
  icon: typeof Store;
  badge: string;
}[] = [
  {
    key: "all",
    label: "All retailers",
    caption: "in Retwho",
    icon: Store,
    badge: "bg-primary/10 text-primary",
  },
  {
    key: "connected",
    label: "Connected",
    caption: "own POS, working",
    icon: CheckCircle2,
    badge: "bg-success/10 text-success",
  },
  {
    key: "attention",
    label: "Needs attention",
    caption: "not connected now",
    icon: AlertTriangle,
    badge: "bg-destructive/10 text-destructive",
  },
  {
    key: "shared",
    label: "Shared default POS",
    caption: "server's panel",
    icon: Link2,
    badge: "bg-warning/15 text-warning",
  },
  {
    key: "none",
    label: "No POS",
    caption: "nothing to read",
    icon: Unplug,
    badge: "bg-muted text-muted-foreground",
  },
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
      header: "Action",
      className: "text-right",
      cell: (_value, row) => (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant={row.posState === "connected" ? "outline" : "default"}
            className="min-w-22"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(row.shopId);
            }}
          >
            {row.posState === "connected" ? "Manage" : "Connect"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* The counts, which are also the filter */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {TILES.map(({ key, label, caption, icon: Icon, badge }) => {
          const value =
            key === "all" ? summary?.total : summary?.[key as PosState];
          const total = summary?.total ?? 0;
          const share =
            total > 0 ? Math.round(((value ?? 0) / total) * 100) : 0;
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
                "flex cursor-pointer flex-col rounded-lg border p-1 text-left transition-colors",
                active
                  ? "border-border bg-muted/60"
                  : "border-border/60 bg-muted/30 hover:bg-muted/50",
              )}
            >
              <span className="flex items-center gap-2 px-2.5 py-2">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-sm bg-foreground/45 text-background">
                  <Icon className="size-3" />
                </span>
                <span className="truncate text-sm font-medium text-foreground">
                  {label}
                </span>
              </span>

              <span className="flex flex-col rounded-md border border-border/60 bg-card px-3 py-3">
                <span className="text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
                  {value ?? "–"}
                </span>
                <span className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-muted-foreground">
                    {caption}
                  </span>
                  {key !== "all" && summary && (
                    <span
                      className={cn(
                        "shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                        badge,
                      )}
                    >
                      {share}%
                    </span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {summary && summary.shared > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-border/60 border-l-2 border-l-warning bg-muted/30 py-2 pr-2 pl-3">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-sm bg-warning/15 text-warning">
            <Link2 className="size-3" />
          </span>
          <p className="min-w-0 flex-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {summary.shared} of {summary.total} retailers
            </span>{" "}
            {summary.shared === 1 ? "uses" : "use"} the shared default POS, not
            their own. Connect each one with its own license key.
          </p>
          {filter !== "shared" && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 shrink-0 px-2 text-xs"
              onClick={() => {
                setFilter("shared");
                setPage(1);
              }}
            >
              Show them
              <ArrowRight className="size-3.5" />
            </Button>
          )}
        </div>
      )}

      {/* Side by side when both show; one alone takes the whole row */}
      <div className="mt-5 mb-6 flex flex-col gap-4 xl:flex-row *:min-w-0 *:flex-1">
        <PosMainSwitch />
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
