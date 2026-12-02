"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Dialog, FieldError, Textarea } from "@/components/ui";
import { Button } from "@/components/ui/button/Button";

import type { Store, StoreAdminStatusPayload } from "../_types/store.types";

interface StoreStatusDialogProps {
  store: Store | null;
  onClose: () => void;
  /** Rethrows on failure, so the dialog stays open with the message. */
  onSubmit: (id: string, data: StoreAdminStatusPayload) => Promise<unknown>;
  saving?: boolean;
}

/**
 * Suspend a store (with a reason the owner will see) or lift a suspension.
 * Suspending stops the owner, its staff and its trading partners from using
 * the store until it is re-activated.
 */
export default function StoreStatusDialog({
  store,
  onClose,
  onSubmit,
  saving,
}: StoreStatusDialogProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Held through the close animation; a new store starts with a fresh reason.
  const [shown, setShown] = useState(store);
  if (store && store !== shown) {
    setShown(store);
    setReason("");
    setError(null);
  }
  if (!shown) return null;

  const suspending = shown.adminStatus !== "suspended";

  const submit = async () => {
    if (suspending && reason.trim().length < 5) {
      setError(
        "Give a reason (at least 5 characters) — the owner will see it.",
      );
      return;
    }
    try {
      await onSubmit(shown._id, {
        adminStatus: suspending ? "suspended" : "active",
        ...(suspending ? { reason: reason.trim() } : {}),
      });
      onClose();
    } catch {
      // The page has already toasted the reason.
    }
  };

  return (
    <Dialog
      open={!!store}
      onClose={onClose}
      size="medium"
      variant={suspending ? "destructive" : "success"}
      title={
        suspending
          ? `Suspend ${shown.companyName}?`
          : `Re-activate ${shown.companyName}?`
      }
      description={
        suspending
          ? "The store stops working on Retwho until you re-activate it."
          : "The store goes back to normal for its owner, staff and partners."
      }
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={suspending ? "destructive" : "success"}
            onClick={submit}
            loading={saving}
          >
            {suspending ? "Suspend Store" : "Re-activate Store"}
          </Button>
        </div>
      }
    >
      {suspending ? (
        <div className="space-y-4">
          <div className="flex gap-3 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
            <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
              <li>The owner and staff cannot enter or manage the store.</li>
              <li>
                Partners cannot connect with it or place / receive new orders
                with it, and it drops out of the store directory.
              </li>
              <li>Existing orders, products and history are kept.</li>
            </ul>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-foreground">
              Reason <span className="text-destructive">*</span>
            </p>
            <Textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              rows={3}
              maxLength={500}
              placeholder="e.g. Unpaid commission for October — please contact billing."
            />
            <p className="text-xs text-muted-foreground">
              Shown to the store owner when they try to use the store.
            </p>
            {error && <FieldError>{error}</FieldError>}
          </div>
        </div>
      ) : (
        <div className="flex gap-3 rounded-lg border border-success/30 bg-success/5 p-3 text-sm">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
          <div className="text-muted-foreground">
            {shown.adminStatusReason ? (
              <>
                Suspended because:{" "}
                <span className="text-foreground">
                  “{shown.adminStatusReason}”
                </span>
              </>
            ) : (
              "This store is currently suspended."
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
