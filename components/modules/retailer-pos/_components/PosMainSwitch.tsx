"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import {
  useGetRetailerPosGlobalPolicyQuery,
  useSetRetailerPosGlobalPolicyMutation,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import PosSwitchLine from "./PosSwitchLine";

type Action = "delete" | "update";

const COPY: Record<Action, { title: string; what: string }> = {
  delete: {
    title: "Delete at the POS",
    what: "Remove a department or a product from a store's POS",
  },
  update: {
    title: "Update at the POS",
    what: "Change a department or a product that is already in a store's POS",
  },
};

/**
 * The main switch for EVERY store. While it is Off, no store can delete or
 * update anything at its POS, whatever the store's own switch says. Both start
 * Off. Each store's own switch is on that store's page.
 */
export default function PosMainSwitch() {
  const { data, isLoading, isError } = useGetRetailerPosGlobalPolicyQuery();
  const [save, { isLoading: saving }] = useSetRetailerPosGlobalPolicyMutation();
  const [confirming, setConfirming] = useState<Action | null>(null);

  if (isLoading) return null;
  if (isError || !data) return null;

  const rows: { action: Action; locked: boolean; allowed: boolean }[] = [
    { action: "delete", locked: data.lockedDelete, allowed: data.allowDelete },
    { action: "update", locked: data.lockedUpdate, allowed: data.allowUpdate },
  ];
  const anyOn = rows.some((row) => row.allowed);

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
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            anyOn
              ? "bg-warning/15 text-warning-foreground"
              : "bg-success/10 text-success",
          )}
        >
          {anyOn ? (
            <ShieldAlert className="size-5" />
          ) : (
            <ShieldCheck className="size-5" />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {anyOn
              ? "Main switch: some changes at the POS are On"
              : "Main switch: every POS is protected"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            This is the switch for every store. While it is Off, no store can
            delete or change anything at its POS, even if the store&apos;s own
            switch is On. Retwho only reads the POS. Each store&apos;s own
            switch is on that store&apos;s page (Manage).
            {!data.canChange && " Only the Super Admin can change this."}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.action}
            className="rounded-lg border border-border bg-background p-3"
          >
            <p className="text-sm font-medium text-foreground">
              {COPY[row.action].title}
            </p>
            <p className="mb-2 text-[11px] text-muted-foreground">
              {COPY[row.action].what}
            </p>

            {row.locked ? (
              <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                <Lock className="mt-0.5 size-3 shrink-0" />
                Locked on the server, so it cannot be turned on from here.
              </p>
            ) : (
              <PosSwitchLine
                label="Main switch (every store)"
                hint="Off = no store can. On = only the stores whose own switch is On."
                allowed={row.allowed}
                canChange={data.canChange}
                confirming={confirming === row.action}
                saving={saving}
                warning={`This lets Retwho ${row.action} real data at the POS of every store whose own switch is also On. Only continue if you are sure.`}
                onAsk={() => setConfirming(row.action)}
                onCancel={() => setConfirming(null)}
                onSave={(allow) => change(row.action, allow)}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
