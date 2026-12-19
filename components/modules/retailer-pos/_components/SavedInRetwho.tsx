"use client";

import {
  CalendarRange,
  CheckCircle2,
  Clock,
  Database,
  Infinity as Forever,
  Sigma,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import type { StoredPos } from "../_types/retailer-pos.types";

const num = (value?: number) =>
  typeof value === "number" ? value.toLocaleString("en-US") : "–";

/** One count, in the same framed card as the counts on the list page. */
function Tile({
  label,
  value,
  hint,
  icon: Icon,
  warn,
}: {
  label: string;
  value?: number;
  hint: string;
  icon: LucideIcon;
  warn?: boolean;
}) {
  return (
    <div className="flex flex-col rounded-lg border border-border/60 bg-muted/30 p-1">
      <span className="flex items-center gap-2 px-2.5 py-2">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-sm bg-foreground/45 text-background">
          <Icon className="size-3" />
        </span>
        <span className="truncate text-sm font-medium text-foreground">
          {label}
        </span>
      </span>
      <span className="flex flex-1 flex-col rounded-md border border-border/60 bg-card px-3 py-3">
        <span
          className={cn(
            "text-2xl leading-none font-semibold tracking-tight tabular-nums",
            warn ? "text-warning" : "text-foreground",
          )}
        >
          {num(value)}
        </span>
        <span className="mt-2 text-xs text-muted-foreground">{hint}</span>
      </span>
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
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Database className="size-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">
              Reports already saved
            </h3>
            <p className="text-xs text-muted-foreground">
              A finished day is saved once and never changes. Reading again only
              adds what is missing.
            </p>
          </div>
        </div>

        {periods?.firstDate && (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/30 px-2.5 py-1 text-xs text-foreground">
            <CalendarRange className="size-3.5 text-muted-foreground" />
            {periods.firstDate}
            <span className="text-muted-foreground">to</span>
            {periods.lastDate}
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label="Periods found"
          value={periods?.total}
          hint="Closed days or shifts the POS has"
          icon={Sigma}
        />
        <Tile
          label="Read in full"
          value={periods?.complete}
          hint="Complete and saved"
          icon={CheckCircle2}
        />
        <Tile
          label="Still waiting"
          value={waiting}
          hint="Read on the next “Read reports”"
          icon={Clock}
          warn={waiting > 0}
        />
        <Tile
          label="Day summaries"
          value={stored?.rollups}
          hint="One total per day, for quick reports"
          icon={Database}
        />
      </div>

      {periods && periods.total > 0 ? (
        <div className="mt-4 rounded-md border border-border/60 bg-muted/30 px-3 py-2.5">
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="text-muted-foreground">Read in full</span>
            <span className="font-medium text-foreground tabular-nums">
              {num(periods.complete)} / {num(periods.total)} · {percent}%
            </span>
          </div>
          <div
            className="h-1 overflow-hidden rounded-full bg-border/60"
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
        <p className="mt-4 rounded-md border border-dashed border-border px-3 py-3 text-center text-xs text-muted-foreground">
          No reports are saved yet. Press “Read reports” above.
        </p>
      )}

      <p className="mt-3 flex items-center gap-1.5 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
        <Forever className="size-3.5" />
        Kept for good: nothing here expires on its own.
      </p>
    </div>
  );
}
