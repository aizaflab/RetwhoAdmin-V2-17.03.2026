"use client";

import { AlertTriangle, ArrowRight, Check, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  useGetRetailerPosReportsQuery,
  useGetRetailerPosRunsQuery,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import type { PosConnection } from "../_types/retailer-pos.types";
import { catalogState, reportState, type StepState } from "./PosSyncSteps";

interface Stage {
  label: string;
  state: StepState;
  text: string;
}

const TEXT: Record<StepState, string> = {
  done: "Done",
  running: "In progress",
  failed: "Needs a retry",
  waiting: "Waiting",
};

/** What the admin should look at next, in plain words. */
function nextHint(stages: Stage[]): string {
  const failed = stages.find((stage) => stage.state === "failed");

  if (failed) return `${failed.label} did not finish. Use "Try again" below.`;

  const running = stages.find((stage) => stage.state === "running");

  if (running)
    return `${running.label} is coming in now. You can leave this page open.`;

  const waiting = stages.find((stage) => stage.state === "waiting");

  if (!waiting) return "Everything is in. Nothing more to do here.";

  return waiting.label === "Connect POS"
    ? "Next: connect the POS above."
    : `Next: ${waiting.label.toLowerCase()} will come in.`;
}

/**
 * The whole setup as a short list, so anyone can see where this retailer stands:
 * connect the POS, then departments, products and reports come in one after the
 * other. Each stage is Done, In progress, Waiting or Needs a retry.
 */
export default function SetupJourney({
  shopId,
  connection,
}: {
  shopId: string;
  connection: PosConnection;
}) {
  const { data: runs } = useGetRetailerPosRunsQuery(shopId);
  const { data: report } = useGetRetailerPosReportsQuery(shopId);

  const run = runs?.[0];
  const catalogRunning = run?.status === "running";
  const connected = connection.mode === "own" && connection.connected;

  const stages: Stage[] = [
    {
      label: "Connect POS",
      state: connected ? "done" : "waiting",
      text: connected
        ? "Connected"
        : connection.mode === "default"
          ? "Using shared POS"
          : "Not connected",
    },
    {
      label: "Departments",
      state: catalogState(run, "department"),
      text: "",
    },
    { label: "Products", state: catalogState(run, "product"), text: "" },
    {
      label: "Reports",
      state: reportState(report, Boolean(catalogRunning)),
      text: "",
    },
  ].map(
    (stage): Stage => ({
      ...stage,
      state: stage.state as StepState,
      text: stage.text || TEXT[stage.state as StepState],
    }),
  );

  const doneCount = stages.filter((stage) => stage.state === "done").length;

  return (
    <section
      aria-label="Setup progress"
      className="flex h-full flex-col rounded-lg border border-border bg-card p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">
          Setup progress
        </h2>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
          {doneCount} of {stages.length} done
        </span>
      </div>

      <ol className="mt-4 flex-1">
        {stages.map((stage, index) => (
          <li
            key={stage.label}
            className="relative flex items-start gap-3 pb-4 last:pb-0"
          >
            {/* The line down to the next step */}
            {index < stages.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-7 bottom-0 left-3.25 w-px",
                  stage.state === "done" ? "bg-success/40" : "bg-border",
                )}
              />
            )}

            <span
              className={cn(
                "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border bg-card text-[11px] font-semibold",
                stage.state === "done" &&
                  "border-success bg-success text-white",
                stage.state === "running" && "border-primary text-primary",
                stage.state === "failed" &&
                  "border-destructive text-destructive",
                stage.state === "waiting" &&
                  "border-border text-muted-foreground",
              )}
            >
              {stage.state === "done" ? (
                <Check className="size-3.5" strokeWidth={3} />
              ) : stage.state === "running" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : stage.state === "failed" ? (
                <AlertTriangle className="size-3.5" />
              ) : (
                index + 1
              )}
            </span>

            <div className="flex min-w-0 flex-1 items-center justify-between gap-2 pt-1">
              <p className="truncate text-sm font-medium text-foreground">
                {stage.label}
              </p>
              <p
                className={cn(
                  "shrink-0 text-xs",
                  stage.state === "done" && "text-success",
                  stage.state === "running" && "text-primary",
                  stage.state === "failed" && "text-destructive",
                  stage.state === "waiting" && "text-muted-foreground",
                )}
              >
                {stage.text}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-4 flex items-start gap-2 rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
        <ArrowRight className="mt-0.5 size-3.5 shrink-0" />
        {nextHint(stages)}
      </p>
    </section>
  );
}
