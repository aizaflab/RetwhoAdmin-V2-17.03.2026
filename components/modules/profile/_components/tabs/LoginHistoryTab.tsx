"use client";

import { useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Monitor,
  ShieldAlert,
  Smartphone,
  Tablet,
  XCircle,
} from "lucide-react";
import { SimpleSelect, Table, type Column } from "@/components/ui";
import { useGetMyLoginHistoryQuery } from "@/featured/profile/profileApiSlice";

import type {
  LoginHistoryItem,
  LoginHistoryMethod,
  LoginHistoryStatus,
} from "../../_types/profile.types";

const STATUS_OPTIONS = [
  { value: "all", label: "All attempts" },
  { value: "success", label: "Successful" },
  { value: "failed", label: "Failed" },
];

const METHOD_LABELS: Record<LoginHistoryMethod, string> = {
  password: "Password",
  two_factor: "Password + 2FA",
  recovery_code: "Recovery code",
};

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

/** "Chrome on Windows" from a raw user-agent — good enough to recognise a device. */
function describeAgent(ua?: string | null): string {
  if (!ua || ua === "unknown") return "Unknown browser";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : /node|undici|axios|curl|PostmanRuntime/i.test(ua)
              ? "API client"
              : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad|iOS/.test(ua)
        ? "iOS"
        : /Mac OS X|Macintosh/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : null;
  return os ? `${browser} on ${os}` : browser;
}

function DeviceIcon({ device }: { device?: string | null }) {
  const d = (device ?? "").toLowerCase().replace(/"/g, "");
  if (d.includes("tablet") || d.includes("ipad"))
    return <Tablet className="size-4 text-muted-foreground" />;
  if (d.includes("mobile") || d.includes("android") || d.includes("ios"))
    return <Smartphone className="size-4 text-muted-foreground" />;
  return <Monitor className="size-4 text-muted-foreground" />;
}

/**
 * Every sign-in attempt on this account — successful or not — for the last
 * 180 days. A failure you do not recognise is the cue to change your password
 * and turn on two-factor authentication.
 */
export default function LoginHistoryTab() {
  const [status, setStatus] = useState<"all" | LoginHistoryStatus>("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data, isLoading, isFetching } = useGetMyLoginHistoryQuery(
    { page, limit, status },
    { refetchOnMountOrArgChange: true },
  );

  const summary = data?.summary;

  const columns: Column<LoginHistoryItem>[] = [
    {
      id: "createdAt",
      header: "When",
      cell: (_v, row) => (
        <span className="text-sm text-foreground">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Result",
      cell: (_v, row) =>
        row.status === "success" ? (
          <span className="inline-flex items-center gap-1 rounded bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
            <CheckCircle2 className="size-3" /> Signed in
          </span>
        ) : (
          <div>
            <span className="inline-flex items-center gap-1 rounded bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
              <XCircle className="size-3" /> Failed
            </span>
            {row.failureReason && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {row.failureReason}
              </p>
            )}
          </div>
        ),
    },
    {
      id: "method",
      header: "Method",
      className: "hidden md:table-cell",
      cell: (_v, row) => (
        <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          <KeyRound className="size-3.5" />
          {METHOD_LABELS[row.method] ?? row.method}
        </span>
      ),
    },
    {
      id: "browser",
      header: "Device",
      cell: (_v, row) => (
        <span className="inline-flex items-center gap-2 text-sm text-foreground">
          <DeviceIcon device={row.device} />
          <span title={row.browser ?? undefined}>
            {describeAgent(row.browser)}
          </span>
        </span>
      ),
    },
    {
      id: "ip",
      header: "IP address",
      className: "hidden sm:table-cell",
      cell: (_v, row) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.ip ?? "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Last successful sign-in
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {formatDateTime(summary?.lastSuccessAt)}
          </p>
          <p className="text-xs text-muted-foreground">
            {summary?.lastSuccessIp ? `from ${summary.lastSuccessIp}` : "—"}
          </p>
        </div>
        <div
          className={`rounded-xl border p-4 ${
            (summary?.failedLast30Days ?? 0) > 0
              ? "border-warning/40 bg-warning/5"
              : "border-border"
          }`}
        >
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <ShieldAlert className="size-3.5" /> Failed attempts (30 days)
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {summary?.failedLast30Days ?? 0}
          </p>
          <p className="text-xs text-muted-foreground">
            Don&apos;t recognise one? Change your password and turn on 2FA.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border p-3 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-base font-medium text-foreground">
            Sign-in attempts
          </h3>
          <div className="w-40">
            <SimpleSelect
              options={STATUS_OPTIONS}
              value={status}
              onChange={(value) => {
                setStatus(value as "all" | LoginHistoryStatus);
                setPage(1);
              }}
              className="h-10 rounded-md bg-card"
            />
          </div>
        </div>
        <Table<LoginHistoryItem>
          data={data?.rows ?? []}
          columns={columns}
          loading={isLoading || isFetching}
          pagination
          page={page}
          setPage={setPage}
          limit={limit}
          setLimit={(value: number) => {
            setLimit(value);
            setPage(1);
          }}
          totalData={data?.meta.total ?? 0}
          bordered
          emptyMessage="No sign-ins recorded yet"
          emptyDescription="Sign-ins are recorded from now on and kept for 180 days."
          headerColor="bg-muted/50"
          tableClassName="min-w-full"
        />
      </div>
    </div>
  );
}
