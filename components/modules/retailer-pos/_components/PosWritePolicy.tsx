"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button/Button";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import {
  useGetRetailerPosWritePolicyQuery,
  useSetRetailerPosWritePolicyMutation,
} from "@/featured/retailer-pos/retailerPosApiSlice";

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
 * What Retwho may do to THIS store's POS only. Both start Off. It also needs
 * the main switch (every store, on the Retailer POS list page) to be On; that
 * switch is shown here for information and changed there. Turning this store's
 * switch ON asks once more first; turning it OFF is one click.
 */
export default function PosWritePolicy({ shopId }: { shopId: string }) {
  const { data, isLoading, isError } =
    useGetRetailerPosWritePolicyQuery(shopId);
  const [save, { isLoading: saving }] = useSetRetailerPosWritePolicyMutation();
  const [confirming, setConfirming] = useState<Action | null>(null);

  if (isLoading) return <Skeleton className="h-72 w-full rounded-lg" />;

  if (isError || !data) return null;

  const change = async (action: Action, allow: boolean) => {
    try {
      await save({
        shopId,
        ...(action === "delete"
          ? { allowDelete: allow }
          : { allowUpdate: allow }),
      }).unwrap();
      setConfirming(null);
      toast.success(
        `${COPY[action].title} is now ${allow ? "On" : "Off"} for this store.`,
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not save."));
    }
  };

  const rows: {
    action: Action;
    locked: boolean;
    applies: boolean;
    mainOn: boolean;
    storeOn: boolean;
  }[] = [
    {
      action: "delete",
      locked: data.lockedDelete,
      applies: data.canDelete,
      mainOn: data.globalDelete,
      storeOn: data.allowDelete,
    },
    {
      action: "update",
      locked: data.lockedUpdate,
      applies: data.canUpdate,
      mainOn: data.globalUpdate,
      storeOn: data.allowUpdate,
    },
  ];
  const anyOpen = rows.some((row) => row.applies);
  const mainState =
    data.globalDelete && data.globalUpdate
      ? "On"
      : data.globalDelete || data.globalUpdate
        ? "Partly on"
        : "Off";

  return (
    <section className="flex h-full flex-col rounded-lg border border-border bg-card p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-md",
              anyOpen
                ? "bg-warning/15 text-warning"
                : "bg-success/10 text-success",
            )}
          >
            {anyOpen ? (
              <ShieldAlert className="size-4" />
            ) : (
              <ShieldCheck className="size-4" />
            )}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">
              Write access at this POS
            </h3>
            <p className="truncate text-xs text-muted-foreground">
              {anyOpen
                ? "Retwho can change what this store's POS holds, as set below."
                : "Retwho only reads this store's POS."}
              {!data.canChange && " Only the Super Admin can change this."}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
            anyOpen
              ? "bg-warning/15 text-warning-foreground"
              : "bg-success/10 text-success",
          )}
        >
          {anyOpen ? "Changes on" : "Protected"}
        </span>
      </header>

      <ul className="mt-4 space-y-2">
        {rows.map((row) => {
          const isConfirming = confirming === row.action;

          return (
            <li
              key={row.action}
              className="rounded-md border border-border/60 bg-muted/30 px-3 py-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                    {COPY[row.action].title}
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-px text-[10px] font-medium",
                        row.applies
                          ? "bg-warning/15 text-warning-foreground"
                          : "bg-success/10 text-success",
                      )}
                    >
                      {row.applies ? "Allowed" : "Blocked"}
                    </span>
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {row.locked
                      ? "Locked on the server."
                      : !row.mainOn
                        ? "Main switch is Off, so this stays blocked."
                        : COPY[row.action].what}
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
                        title="This store's own switch"
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium",
                          row.storeOn
                            ? "bg-warning/15 text-warning-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {row.storeOn ? "On" : "Off"}
                      </span>
                      {data.canChange &&
                        !isConfirming &&
                        (row.storeOn ? (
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
                <div className="mt-2.5 rounded-md border border-warning/30 border-l-2 border-l-warning bg-warning/5 p-2.5">
                  <p className="text-[11px] text-foreground">
                    This lets Retwho {row.action} real data at this store&apos;s
                    POS (when the main switch is On too).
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

      {/* The switch for every store, and when this store's switch changed */}
      <dl className="mt-auto grid grid-cols-2 gap-2 pt-2">
        <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
          <dt className="text-[11px] text-muted-foreground">
            Main switch (all stores)
          </dt>
          <dd className="text-sm font-medium text-foreground">{mainState}</dd>
        </div>
        <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
          <dt className="text-[11px] text-muted-foreground">Last changed</dt>
          <dd
            className="text-sm font-medium text-foreground"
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
