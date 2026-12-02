"use client";

import { AlertTriangle, CheckCircle2, Circle, Loader2 } from "lucide-react";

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

/**
 * The whole setup in one line, so anyone can see where this retailer stands:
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
  ].map((stage): Stage => ({
    ...stage,
    state: stage.state as StepState,
    text: stage.text || TEXT[stage.state as StepState],
  }));

  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {stages.map((stage, index) => (
        <li
          key={stage.label}
          className={cn(
            "flex items-center gap-3 rounded-xl border p-3",
            stage.state === "done" && "border-success/30 bg-success/5",
            stage.state === "running" && "border-primary/30 bg-primary/5",
            stage.state === "failed" &&
              "border-destructive/30 bg-destructive/5",
            stage.state === "waiting" && "border-border bg-card",
          )}
        >
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
              stage.state === "done" && "bg-success/15 text-success",
              stage.state === "running" && "bg-primary/15 text-primary",
              stage.state === "failed" && "bg-destructive/15 text-destructive",
              stage.state === "waiting" && "bg-muted text-muted-foreground",
            )}
          >
            {stage.state === "done" ? (
              <CheckCircle2 className="size-4" />
            ) : stage.state === "running" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : stage.state === "failed" ? (
              <AlertTriangle className="size-4" />
            ) : index === 0 ? (
              <Circle className="size-4" />
            ) : (
              index + 1
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {index + 1}. {stage.label}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {stage.text}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
