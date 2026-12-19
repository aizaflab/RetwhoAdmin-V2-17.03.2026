"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button/Button";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import {
  useGetRetailerPosGlobalPolicyQuery,
  useSetRetailerPosGlobalPolicyMutation,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import SettingCardError from "./SettingCardError";

type Action = "delete" | "update";

const COPY: Record<Action, { title: string; what: string }> = {
  delete: {
    title: "Delete at the POS",
    what: "Remove departments or products",
  },
  update: {
    title: "Update at the POS",
    what: "Change existing departments or products",
  },
};

/**
 * The main switch for EVERY store. While it is Off, no store can delete or
 * update anything at its POS, whatever the store's own switch says. Both start
 * Off. Each store's own switch is on that store's page. Turning one ON asks once
 * more first; turning it OFF is one click.
 */
export default function PosMainSwitch() {
  const { data, isLoading, isError, refetch } =
    useGetRetailerPosGlobalPolicyQuery();
  const [save, { isLoading: saving }] = useSetRetailerPosGlobalPolicyMutation();
  const [confirming, setConfirming] = useState<Action | null>(null);

  if (isLoading) return <Skeleton className="h-52 w-full rounded-lg" />;
  if (isError || !data) {
    return (
      <SettingCardError
        icon={ShieldCheck}
        title="POS write access"
        onRetry={() => refetch()}
      />
    );
  }

  const rows: { action: Action; locked: boolean; allowed: boolean }[] = [
    { action: "delete", locked: data.lockedDelete, allowed: data.allowDelete },
    { action: "update", locked: data.lockedUpdate, allowed: data.allowUpdate },
  ];
  const anyOn = rows.some((row) => row.allowed);
  const canDo =
    data.allowDelete && data.allowUpdate
      ? "Read, update & delete"
      : data.allowDelete
        ? "Read & delete"
        : data.allowUpdate
          ? "Read & update"
          : "Read only";

  const change = async (action: Action, allow: boolean) => {
    try {
      await save(
        action === "delete" ? { allowDelete: allow } : { allowUpdate: allow },
      ).unwrap();
      setConfirming(null);
      toast.success(
        `${COPY[action].title} main switch is now ${allow ? "On" : "Off"}.`,
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not save."));
    }
  };

  return (
    <section className="@container flex flex-col rounded-lg border border-border bg-card p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-md",
              anyOn
                ? "bg-warning/15 text-warning"
                : "bg-success/10 text-success",
            )}
          >
            {anyOn ? (
              <ShieldAlert className="size-4" />
            ) : (
              <ShieldCheck className="size-4" />
            )}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">
              POS write access
            </h3>
            <p
              className="truncate text-xs text-muted-foreground"
              title="A store also needs its own switch On (on its Manage page)."
            >
              Main switch for every store. While Off, Retwho only reads the POS.
              {!data.canChange && " Only the Super Admin can change this."}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
            anyOn
              ? "bg-warning/15 text-warning-foreground"
              : "bg-success/10 text-success",
          )}
        >
          {anyOn ? "Partly on" : "Protected"}
        </span>
      </header>

      <ul className="mt-4 mb-2 grid grid-cols-1 gap-2 @3xl:grid-cols-2">
        {rows.map((row) => {
          const isConfirming = confirming === row.action;

          return (
            <li
              key={row.action}
              className="rounded-md border border-border/60 bg-muted/30 px-3 py-2"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {COPY[row.action].title}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {COPY[row.action].what}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {row.locked ? (
                    <span
                      title="Locked on the server, so it cannot be turned on from here."
                      className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                    >
                      <Lock className="size-3" />
                      Locked
                    </span>
                  ) : (
                    <>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium",
                          row.allowed
                            ? "bg-warning/15 text-warning-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {row.allowed ? "On" : "Off"}
                      </span>
                      {data.canChange &&
                        !isConfirming &&
                        (row.allowed ? (
                          <Button
                            size="sm"
                            variant="outline"
                            loading={saving}
                            onClick={() => change(row.action, false)}
                          >
                            Turn off
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirming(row.action)}
                          >
                            Turn on
                          </Button>
                        ))}
                    </>
                  )}
                </div>
              </div>

              {isConfirming && (
                <div className="mt-2.5 rounded-md bg-warning/10 p-2.5">
                  <p className="text-[11px] text-foreground">
                    This lets Retwho {row.action} real data at the POS of every
                    store whose own switch is also On.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button
                      size="sm"
                      loading={saving}
                      onClick={() => change(row.action, true)}
                    >
                      Yes, turn on
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirming(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* What Retwho may do at the POS now, and when that last changed */}
      <dl className="mt-auto grid grid-cols-2 gap-2 pt-2">
        <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-muted/30 px-3 py-1.5">
          <dt className="truncate text-[11px] text-muted-foreground">
            Retwho at the POS
          </dt>
          <dd className="shrink-0 text-xs font-medium text-foreground">
            {canDo}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-muted/30 px-3 py-1.5">
          <dt className="truncate text-[11px] text-muted-foreground">
            Last changed
          </dt>
          <dd
            className="shrink-0 text-xs font-medium text-foreground"
            title={
              data.changedAt
                ? new Date(data.changedAt).toLocaleString()
                : undefined
            }
          >
            {data.changedAt
              ? new Date(data.changedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Never"}
          </dd>
        </div>
      </dl>
    </section>
  );
}
