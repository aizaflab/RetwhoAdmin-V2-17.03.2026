"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  FileBarChart,
  Loader2,
  Package,
  RefreshCw,
  Tag,
  type LucideIcon,
} from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button/Button";
import {
  useGetRetailerPosReportsQuery,
  useGetRetailerPosRunsQuery,
  useStartRetailerPosImportMutation,
  useStartRetailerPosReportsMutation,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import type {
  CatalogCounts,
  CatalogRun,
  CatalogType,
  ReportImport,
} from "../_types/retailer-pos.types";
import { describeWindow } from "./reportWindow";

export type StepState = "waiting" | "running" | "done" | "failed";

const fmt = (value: number) => value.toLocaleString("en-US");

const ORDER: CatalogType[] = ["department", "product"];

/** The words a person can act on, for what the POS or the connector said. */
const friendlyFailure = (message?: string | null) => {
  const text = (message ?? "").toLowerCase();

  if (
    text.includes("unavailable") ||
    text.includes("did not respond") ||
    text.includes("timeout") ||
    text.includes("could not give")
  ) {
    return `The POS did not give the data. Make sure the POS is switched on and online at the store, then press Try again.${message ? ` (The POS said: "${message}")` : ""}`;
  }

  return message || "The read of the POS stopped before it finished.";
};

/** Where one of the two catalog steps stands, from the latest run. */
export const catalogState = (
  run: CatalogRun | undefined,
  type: CatalogType,
) => {
  if (!run) return "waiting" as StepState;

  const mine = ORDER.indexOf(type);
  const now = run.current ? ORDER.indexOf(run.current.type) : -1;

  if (run.status === "running") {
    if (!run.current) return mine === 0 ? "running" : "waiting";
    if (mine < now) return "done";
    return mine === now ? "running" : "waiting";
  }

  if (run.status === "done" || run.status === "done_with_errors") return "done";
  if (run.current && mine < now) return "done";
  if (run.current && mine === now) return "failed";
  return mine === 0 ? "failed" : "waiting";
};

const catalogPercent = (
  run: CatalogRun | undefined,
  type: CatalogType,
  state: StepState,
) => {
  if (state === "done") return 100;
  if (state !== "running" || !run?.current) return 0;
  if (run.current.type !== type || run.current.totalPages < 1) return 0;

  return Math.min(
    99,
    Math.round((run.current.page / run.current.totalPages) * 100),
  );
};

function Chip({
  label,
  value,
  bad,
}: {
  label: string;
  value: number;
  bad?: boolean;
}) {
  return (
    <span
      className={cn(
        "rounded-sm border px-1.5 py-0.5 text-[11px]",
        bad && value > 0
          ? "border-destructive/20 bg-destructive/5 text-destructive"
          : "border-border/60 bg-card text-muted-foreground",
      )}
    >
      {label}{" "}
      <span className="font-medium text-foreground tabular-nums">
        {fmt(value)}
      </span>
    </span>
  );
}

const STATE_CHIP: Record<StepState, string> = {
  done: "bg-success/10 text-success",
  running: "bg-primary/10 text-primary",
  failed: "bg-destructive/10 text-destructive",
  waiting: "bg-muted text-muted-foreground",
};

function Step({
  title,
  icon: Icon,
  state,
  percent,
  note,
  chips,
}: {
  title: string;
  icon: LucideIcon;
  state: StepState;
  percent: number;
  note: string;
  chips: { label: string; value: number; bad?: boolean }[];
}) {
  return (
    <div className="flex flex-col rounded-md border border-border/60 bg-muted/30 p-3">
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-sm",
            STATE_CHIP[state],
          )}
        >
          {state === "done" ? (
            <CheckCircle2 className="size-3.5" />
          ) : state === "running" ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : state === "failed" ? (
            <AlertTriangle className="size-3.5" />
          ) : (
            <Icon className="size-3.5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="truncate text-[11px] text-muted-foreground">{note}</p>
        </div>
        <span className="text-xs font-medium text-foreground tabular-nums">
          {percent}%
        </span>
      </div>

      <div
        className="mt-3 h-1 overflow-hidden rounded-full bg-border/60"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${title} progress`}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500",
            state === "failed"
              ? "bg-destructive"
              : state === "done"
                ? "bg-success"
                : "bg-primary",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-1">
        {chips.map((chip) => (
          <Chip key={chip.label} {...chip} />
        ))}
      </div>
    </div>
  );
}

export const reportState = (
  report: ReportImport | undefined,
  waiting: boolean,
): StepState => {
  if (!report || report.status === "idle") return "waiting";
  if (report.status === "running") return waiting ? "waiting" : "running";
  return report.status === "done" ? "done" : "failed";
};

/**
 * What comes in from the POS once it is connected: the departments first, then
 * the products, then the reports for the chosen history. Each has its own bar
 * and counts. Kept up to date while anything is running. The POS is only read.
 */
export default function PosSyncSteps({ shopId }: { shopId: string }) {
  // Looked at every two seconds while something is running, and not otherwise
  const [pollMs, setPollMs] = useState(2000);
  const { data: runs, isLoading } = useGetRetailerPosRunsQuery(shopId, {
    pollingInterval: pollMs,
  });
  const { data: report } = useGetRetailerPosReportsQuery(shopId, {
    pollingInterval: pollMs,
  });
  const [startImport, { isLoading: startingImport }] =
    useStartRetailerPosImportMutation();
  const [startReports, { isLoading: startingReports }] =
    useStartRetailerPosReportsMutation();

  const run = runs?.[0];
  const catalogRunning = run?.status === "running";
  const reportsRunning = report?.status === "running";
  const wanted = catalogRunning || reportsRunning ? 2000 : 0;

  if (pollMs !== wanted) setPollMs(wanted);

  const catalogFailed =
    run && (run.status === "failed" || run.status === "interrupted");

  const run_ = async (action: () => Promise<unknown>, ok: string) => {
    try {
      await action();
      toast.success(ok);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not start."));
    }
  };

  const counts = (type: CatalogType): CatalogCounts =>
    run?.counts?.[type] ?? {
      read: 0,
      created: 0,
      updated: 0,
      linked: 0,
      skipped: 0,
      failed: 0,
    };

  const catalogStep = (type: CatalogType, title: string, icon: LucideIcon) => {
    const state = catalogState(run, type);
    const c = counts(type);
    const current = run?.current?.type === type ? run.current : null;

    return (
      <Step
        key={type}
        title={title}
        icon={icon}
        state={state}
        percent={catalogPercent(run, type, state)}
        note={
          state === "done"
            ? "Brought in"
            : state === "failed"
              ? "Not finished"
              : state === "running"
                ? current
                  ? `Page ${fmt(current.page)} of ${fmt(current.totalPages)} done`
                  : "Starting…"
                : "Waiting for the step before"
        }
        chips={[
          { label: "Read", value: c.read },
          { label: "Added", value: c.created + c.linked },
          { label: "Updated", value: c.updated },
          { label: "Already there", value: c.skipped },
          { label: "Failed", value: c.failed, bad: true },
        ]}
      />
    );
  };

  const rState = reportState(report, Boolean(catalogRunning));
  const rPercent =
    rState === "done"
      ? 100
      : report && report.total > 0
        ? Math.min(99, Math.round((report.done / report.total) * 100))
        : 0;

  const alert =
    "flex items-start gap-2 rounded-md border border-destructive/20 border-l-2 border-l-destructive bg-destructive/5 px-3 py-2 text-xs text-destructive";

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <ArrowDownToLine className="size-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">
              Read from the POS
            </h3>
            <p className="truncate text-xs text-muted-foreground">
              Departments, then products, then reports.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={Boolean(catalogRunning)}
            loading={startingImport}
            onClick={() =>
              run_(
                () => startImport(shopId).unwrap(),
                "Reading the departments and products…",
              )
            }
            startIcon={<RefreshCw className="size-3.5" />}
          >
            {catalogFailed ? "Try again" : "Read departments & products"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={reportsRunning}
            loading={startingReports}
            onClick={() =>
              run_(
                () => startReports({ shopId }).unwrap(),
                "Reading the reports…",
              )
            }
            startIcon={<RefreshCw className="size-3.5" />}
          >
            {report?.status === "failed" ? "Try again" : "Read reports"}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-md border border-border/60 bg-muted/40"
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          {catalogStep("department", "Departments", Tag)}
          {catalogStep("product", "Products", Package)}
          <Step
            title="Reports"
            icon={FileBarChart}
            state={rState}
            percent={rPercent}
            note={
              rState === "done"
                ? `Saved for ${describeWindow(report?.window)}`
                : rState === "running"
                  ? `${fmt(report?.done ?? 0)} of ${fmt(report?.total ?? 0)} read`
                  : rState === "failed"
                    ? "Not finished"
                    : "Waiting for the step before"
            }
            chips={[
              { label: "Periods", value: report?.total ?? 0 },
              { label: "Read in full", value: report?.done ?? 0 },
              {
                label: "Left",
                value: Math.max((report?.total ?? 0) - (report?.done ?? 0), 0),
              },
            ]}
          />
        </div>
      )}

      {(catalogFailed ||
        report?.status === "failed" ||
        run?.status === "done_with_errors") && (
        <div className="mt-3 space-y-2">
          {catalogFailed && (
            <p className={alert}>
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              {friendlyFailure(run?.error)}
            </p>
          )}
          {report?.status === "failed" && (
            <p className={alert}>
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              Reports: {friendlyFailure(report.error)}
            </p>
          )}
          {run?.status === "done_with_errors" && (
            <p className={alert}>
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              Some records were set aside. The list below says why.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
