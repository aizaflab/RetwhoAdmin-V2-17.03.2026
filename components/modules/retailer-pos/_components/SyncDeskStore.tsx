"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine } from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button/Button";
import {
  useGetSyncDeskShopQuery,
  useSetSyncDeskShopMutation,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import {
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

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground">
        Loading SyncDesk…
      </div>
    );
  }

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
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            SYNC_MODE_META[data.mode].badge,
          )}
        >
          <ArrowLeftRight className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            SyncDesk: {SYNC_MODE_META[data.mode].label}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {SYNC_MODE_META[data.mode].short} ({SYNC_SOURCE_LABEL[data.source]}
            ).
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-muted/50 p-2.5">
          <dt className="flex items-center gap-1 text-muted-foreground">
            <ArrowDownToLine className="size-3.5" />
            From the POS, waiting
          </dt>
          <dd className="mt-0.5 font-mono text-lg font-semibold text-foreground tabular-nums">
            {data.inbox.open}
          </dd>
          {data.inbox.failed > 0 && (
            <dd className="text-[11px] text-destructive">
              {data.inbox.failed} could not be applied
            </dd>
          )}
        </div>
        <div className="rounded-lg bg-muted/50 p-2.5">
          <dt className="flex items-center gap-1 text-muted-foreground">
            <ArrowUpFromLine className="size-3.5" />
            To the POS, not sent
          </dt>
          <dd className="mt-0.5 font-mono text-lg font-semibold text-foreground tabular-nums">
            {data.outbound.open}
          </dd>
          {data.outbound.failed > 0 && (
            <dd className="text-[11px] text-destructive">
              {data.outbound.failed} failed
            </dd>
          )}
        </div>
      </dl>

      <div className="mt-4">
        <SyncModePicker
          label="SyncDesk for this store"
          value={shown}
          disabled={!data.canChange || saving}
          options={[
            {
              value: "follow",
              label: "Follow all stores",
              text: `${followLabel}. Uses whatever is chosen for every store.`,
            },
            ...SYNC_MODES.map((mode) => ({
              value: mode,
              label: SYNC_MODE_META[mode].label,
              text: SYNC_MODE_META[mode].short,
            })),
          ]}
          onChange={(value) => setPicked(value as Choice)}
        />
      </div>

      {changed && picked && (
        <div className="mt-3 rounded-md bg-warning/10 p-3">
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
