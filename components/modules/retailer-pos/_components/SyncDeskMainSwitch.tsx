"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeftRight } from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button/Button";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import {
  useGetSyncDeskGlobalQuery,
  useSetSyncDeskGlobalMutation,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import {
  SYNC_MODE_ICON,
  SYNC_MODE_META,
  SYNC_MODES,
} from "../_data/syncdesk-modes";
import type { SyncMode } from "../_types/retailer-pos.types";
import SettingCardError from "./SettingCardError";
import SyncModePicker from "./SyncModePicker";

/**
 * SyncDesk for EVERY store at once: do departments and products move between
 * Retwho and the POS by themselves (Auto), wait for the retailer (Review), or not
 * move at all (Off). A store can have its own choice on its own page; that beats
 * this one. Until somebody chooses, stores are on Review.
 */
export default function SyncDeskMainSwitch() {
  const { data, isLoading, isError, refetch } = useGetSyncDeskGlobalQuery();
  const [save, { isLoading: saving }] = useSetSyncDeskGlobalMutation();
  const [picked, setPicked] = useState<SyncMode | null>(null);
  const [resetStores, setResetStores] = useState(false);

  if (isLoading) return <Skeleton className="h-52 w-full rounded-lg" />;
  if (isError || !data) {
    return (
      <SettingCardError
        icon={ArrowLeftRight}
        title="SyncDesk"
        onRetry={() => refetch()}
      />
    );
  }

  const current = data.effectiveMode;
  // What is chosen on screen, saved or not
  const shown = picked ?? current;
  const changed = picked !== null && picked !== data.mode;
  const own = data.storesWithOwnChoice;

  const cancel = () => {
    setPicked(null);
    setResetStores(false);
  };

  const confirm = async () => {
    if (!picked) return;

    try {
      const out = await save({
        mode: picked,
        ...(resetStores ? { resetStores: true } : {}),
      }).unwrap();

      toast.success(
        `SyncDesk for all stores is now ${SYNC_MODE_META[picked].label}.${
          out.storesReset
            ? ` ${out.storesReset} store${out.storesReset === 1 ? "" : "s"} now follow it.`
            : ""
        }`,
      );
      cancel();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not save."));
    }
  };

  const disabled = !data.canChange || saving;

  return (
    <section className="flex flex-col rounded-lg border border-border bg-card p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-md",
              SYNC_MODE_META[current].badge,
            )}
          >
            <ArrowLeftRight className="size-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">SyncDesk</h3>
            <p className="text-xs text-muted-foreground">
              How departments and products move between Retwho and the POS.
              {!data.canChange && " Only the Super Admin can change this."}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
            SYNC_MODE_META[current].badge,
          )}
        >
          {SYNC_MODE_META[current].label}
          {data.mode === null && " · default"}
        </span>
      </header>

      <div className="mt-4">
        <SyncModePicker
          label="SyncDesk for all stores"
          value={shown}
          disabled={disabled}
          options={SYNC_MODES.map((mode) => ({
            value: mode,
            label: SYNC_MODE_META[mode].label,
            lead: SYNC_MODE_META[mode].short,
            text: SYNC_MODE_META[mode].text,
            icon: SYNC_MODE_ICON[mode],
          }))}
          onChange={(value) => setPicked(value as SyncMode)}
        />
      </div>

      {changed && picked && (
        <div className="mt-3 rounded-md bg-warning/10 p-3">
          <p className="text-xs text-foreground">
            {picked === "auto"
              ? "Auto moves data in both directions without anyone looking, for every store that follows this choice. Deleting or changing something that is already at a POS still needs the POS switches above."
              : picked === "off"
                ? "Off stops everything for every store that follows this choice: nothing moves, and retailers cannot sync."
                : "Review keeps everything waiting until each retailer syncs it."}
          </p>

          {own > 0 && (
            <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={resetStores}
                onChange={(e) => setResetStores(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Also hand the {own} store{own === 1 ? "" : "s"} that{" "}
                {own === 1 ? "has" : "have"} their own choice back to this one.
              </span>
            </label>
          )}

          <div className="mt-3 flex gap-2">
            <Button size="sm" loading={saving} onClick={confirm}>
              {`Set all stores to ${SYNC_MODE_META[picked].label}`}
            </Button>
            <Button size="sm" variant="ghost" onClick={cancel}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Who follows this choice, and when it last changed */}
      <dl className="mt-auto grid grid-cols-2 gap-2 pt-2">
        <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
          <dt className="text-[11px] text-muted-foreground">Own choice</dt>
          <dd className="text-sm font-medium text-foreground">
            {own > 0
              ? `${own} store${own === 1 ? "" : "s"} (Manage)`
              : "None, all follow"}
          </dd>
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
