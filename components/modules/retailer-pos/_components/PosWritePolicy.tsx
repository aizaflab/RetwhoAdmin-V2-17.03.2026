"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import {
  useGetRetailerPosWritePolicyQuery,
  useSetRetailerPosWritePolicyMutation,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import PosSwitchLine from "./PosSwitchLine";

type Action = "delete" | "update";

const COPY: Record<Action, { title: string; what: string }> = {
  delete: {
    title: "Delete at the POS",
    what: "Remove a department or a product from this store's POS",
  },
  update: {
    title: "Update at the POS",
    what: "Change a department or a product that is already in this store's POS",
  },
};

/**
 * What Retwho may do to THIS store's POS only. Both start Off. It also needs
 * the main switch (every store, on the Retailer POS list page) to be On; that
 * switch is shown here for information and changed there.
 */
export default function PosWritePolicy({ shopId }: { shopId: string }) {
  const { data, isLoading, isError } =
    useGetRetailerPosWritePolicyQuery(shopId);
  const [save, { isLoading: saving }] = useSetRetailerPosWritePolicyMutation();
  const [confirming, setConfirming] = useState<Action | null>(null);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground">
        Loading what is allowed at the POS…
      </div>
    );
  }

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

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            anyOpen
              ? "bg-warning/15 text-warning-foreground"
              : "bg-success/10 text-success",
          )}
        >
          {anyOpen ? (
            <ShieldAlert className="size-5" />
          ) : (
            <ShieldCheck className="size-5" />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {anyOpen ? "Changes at this POS are on" : "POS is protected"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {anyOpen
              ? "Retwho can change what this store's POS holds, as set below."
              : "Retwho only reads this store's POS. It cannot delete or change anything there."}
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-3">
        {rows.map((row) => (
          <li
            key={row.action}
            className="rounded-lg border border-border bg-background p-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {COPY[row.action].title}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {COPY[row.action].what}
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium",
                  row.applies
                    ? "bg-warning/15 text-warning-foreground"
                    : "bg-success/10 text-success",
                )}
              >
                {row.applies ? "Allowed" : "Blocked"}
              </span>
            </div>

            {row.locked ? (
              <p className="mt-2 flex items-start gap-1.5 text-[11px] text-muted-foreground">
                <Lock className="mt-0.5 size-3 shrink-0" />
                Locked on the server, so it cannot be turned on from here.
              </p>
            ) : (
              <div className="mt-2 space-y-1.5">
                <PosSwitchLine
                  label="This store"
                  hint="Only this store. It also needs the main switch to be On."
                  allowed={row.storeOn}
                  canChange={data.canChange}
                  confirming={confirming === row.action}
                  saving={saving}
                  warning={`This lets Retwho ${row.action} real data at this store's POS (when the main switch is On too). Only continue if you are sure.`}
                  onAsk={() => setConfirming(row.action)}
                  onCancel={() => setConfirming(null)}
                  onSave={(allow) => change(row.action, allow)}
                />
                {!row.mainOn && (
                  <p className="px-1 text-[11px] text-muted-foreground">
                    The main switch for every store is Off, so this stays
                    blocked. It is changed on the Retailer POS list page.
                  </p>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {!data.canChange && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          Only the Super Admin can change this.
        </p>
      )}
      {data.changedAt && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          Last changed {new Date(data.changedAt).toLocaleString()}.
        </p>
      )}
    </div>
  );
}
