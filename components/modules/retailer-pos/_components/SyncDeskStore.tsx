"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Layers,
} from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button/Button";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import {
  useGetSyncDeskShopQuery,
  useSetSyncDeskShopMutation,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import {
  SYNC_MODE_ICON,
  SYNC_MODE_META,
  SYNC_MODES,
  SYNC_SOURCE_LABEL,
} from "../_data/syncdesk-modes";
import type { SyncMode } from "../_types/retailer-pos.types";
import SyncModePicker from "./SyncModePicker";

// "follow" is this store having no choice of its own
type Choice = SyncMode | "follow";

/**
 * SyncDesk for ONE store: how its departments and products move between Retwho
 * and its POS. A choice here beats the one for all stores; "Follow all stores"
 * takes it back. Also shows what is waiting, so the Super Admin can see why a
 * store on Review looks quiet.
 */
export default function SyncDeskStore({ shopId }: { shopId: string }) {
  const { data, isLoading, isError } = useGetSyncDeskShopQuery(shopId);
  const [save, { isLoading: saving }] = useSetSyncDeskShopMutation();
  const [picked, setPicked] = useState<Choice | null>(null);

  if (isLoading) return <Skeleton className="h-72 w-full rounded-lg" />;

  if (isError || !data) return null;

  const saved: Choice = data.shopMode ?? "follow";
  const shown = picked ?? saved;
  const changed = picked !== null && picked !== saved;
  const followLabel = data.globalMode
    ? `Currently ${SYNC_MODE_META[data.globalMode].label}`
    : "Currently Review (nobody has chosen yet)";

  const confirm = async () => {
    if (!picked) return;

    try {
      await save({
        shopId,
        mode: picked === "follow" ? null : picked,
      }).unwrap();
      toast.success(
        picked === "follow"
          ? "This store now follows the choice for all stores."
          : `SyncDesk is now ${SYNC_MODE_META[picked].label} for this store.`,
      );
      setPicked(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not save."));
    }
  };

  return (
    <section className="flex h-full flex-col rounded-lg border border-border bg-card p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-md",
              SYNC_MODE_META[data.mode].badge,
            )}
          >
            <ArrowLeftRight className="size-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">SyncDesk</h3>
            <p className="truncate text-xs text-muted-foreground">
              {SYNC_MODE_META[data.mode].short},{" "}
              {SYNC_SOURCE_LABEL[data.source]}.
              {!data.canChange && " Only the Super Admin can change this."}
            </p>
          </div>
        </div>
        <span
          title={
            data.changedAt
              ? `Last changed ${new Date(data.changedAt).toLocaleString()}`
              : undefined
          }
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
            SYNC_MODE_META[data.mode].badge,
          )}
        >
          {SYNC_MODE_META[data.mode].label}
        </span>
      </header>

      <div className="mt-4">
        <SyncModePicker
          label="SyncDesk for this store"
          value={shown}
          disabled={!data.canChange || saving}
          options={[
            {
              value: "follow",
              label: "Follow all",
              lead: followLabel,
              text: "Uses whatever is chosen for every store.",
              icon: Layers,
            },
            ...SYNC_MODES.map((mode) => ({
              value: mode,
              label: SYNC_MODE_META[mode].label,
              lead: SYNC_MODE_META[mode].short,
              text: SYNC_MODE_META[mode].text,
              icon: SYNC_MODE_ICON[mode],
            })),
          ]}
          onChange={(value) => setPicked(value as Choice)}
        />
      </div>

      {changed && picked && (
        <div className="mt-3 rounded-md border border-warning/30 border-l-2 border-l-warning bg-warning/5 p-3">
          <p className="text-xs text-foreground">
            {picked === "auto"
              ? "Auto moves this store's data in both directions without anyone looking. Deleting or changing something that is already at the POS still needs the POS switches."
              : picked === "off"
                ? "Off stops everything for this store: nothing moves, and the retailer cannot sync."
                : picked === "review"
                  ? "Review keeps everything waiting until the retailer syncs it."
                  : "This store will use whatever is chosen for all stores."}
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" loading={saving} onClick={confirm}>
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPicked(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* What is waiting in each direction */}
      <dl className="mt-auto grid grid-cols-2 gap-2 pt-2">
        <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
          <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <ArrowDownToLine className="size-3" />
            From the POS, waiting
          </dt>
          <dd className="text-sm font-medium text-foreground tabular-nums">
            {data.inbox.open}
            {data.inbox.failed > 0 && (
              <span className="ml-1.5 text-[11px] font-normal text-destructive">
                {data.inbox.failed} could not be applied
              </span>
            )}
          </dd>
        </div>
        <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
          <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <ArrowUpFromLine className="size-3" />
            To the POS, not sent
          </dt>
          <dd className="text-sm font-medium text-foreground tabular-nums">
            {data.outbound.open}
            {data.outbound.failed > 0 && (
              <span className="ml-1.5 text-[11px] font-normal text-destructive">
                {data.outbound.failed} failed
              </span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
