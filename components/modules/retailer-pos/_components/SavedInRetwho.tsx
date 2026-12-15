"use client";

import {
  CalendarRange,
  CheckCircle2,
  Clock,
  Database,
  Sigma,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import type { StoredPos } from "../_types/retailer-pos.types";

const num = (value?: number) =>
  typeof value === "number" ? value.toLocaleString("en-US") : "–";

function Tile({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value?: number;
  hint: string;
  icon: LucideIcon;
  tone: "primary" | "success" | "warning" | "muted";
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex size-7 items-center justify-center rounded-lg",
            tone === "primary" && "bg-primary/10 text-primary",
            tone === "success" && "bg-success/10 text-success",
            tone === "warning" && "bg-warning/15 text-warning-foreground",
            tone === "muted" && "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-3.5" />
        </span>
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
      </div>
      <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
        {num(value)}
      </p>
      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}

/**
 * What is already kept in Retwho for this store: the closed days and shifts
 * read from the POS. They are kept for good (nothing expires) and do not
 * change; reading again only adds what is missing.
 */
export default function SavedInRetwho({ stored }: { stored?: StoredPos }) {
  const periods = stored?.periods;
  const waiting = (periods?.pending ?? 0) + (periods?.partial ?? 0);
  const percent =
    periods && periods.total > 0
      ? Math.round((periods.complete / periods.total) * 100)
      : 0;

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Database className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Reports already saved
            </h2>
            <p className="mt-0.5 max-w-xl text-xs text-muted-foreground">
              The reports already read from the POS and kept here. A finished
              day is saved once and never changes. Reading again only adds what
              is missing, so nothing is counted twice.
            </p>
          </div>
        </div>

        {periods?.firstDate && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-foreground">
            <CalendarRange className="size-3.5 text-muted-foreground" />
            {periods.firstDate} to {periods.lastDate}
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label="Periods found"
          value={periods?.total}
          hint="Closed days or shifts the POS has"
          icon={Sigma}
          tone="primary"
        />
        <Tile
          label="Read in full"
          value={periods?.complete}
          hint="Complete and saved"
          icon={CheckCircle2}
          tone="success"
        />
        <Tile
          label="Still waiting"
          value={waiting}
          hint="Will be read on the next “Read reports”"
          icon={Clock}
          tone={waiting > 0 ? "warning" : "muted"}
        />
        <Tile
          label="Day summaries"
          value={stored?.rollups}
          hint="One total per day, for quick reports"
          icon={Database}
          tone="muted"
        />
      </div>

      {periods && periods.total > 0 ? (
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
            <span>Read in full</span>
            <span className="font-mono tabular-nums">{percent}%</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Reports read in full"
          >
            <div
              className="h-full rounded-full bg-success transition-[width] duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          No reports are saved yet. Press “Read reports” above.
        </p>
      )}

      <p className="mt-3 text-[11px] text-muted-foreground">
        Kept for good: nothing here expires on its own.
      </p>
    </div>
  );
}
