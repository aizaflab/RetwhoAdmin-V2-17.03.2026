"use client";

import { useState } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { Button } from "@/components/ui/button/Button";
import { Input } from "@/components/ui/input/Input";
import { useRetakeRetailerPosDayMutation } from "@/featured/retailer-pos/retailerPosApiSlice";

// A period file as the POS names it: 2026-12-09.860
const PERIOD_FILE = /^\d{4}-\d{2}-\d{2}\.\d+$/;

const sum = (removed: Record<string, number>) =>
  Object.values(removed).reduce((total, n) => total + n, 0);

/**
 * "Take this day again": forgets Retwho's OWN copy of one closed Shift or Day,
 * so the connector sends it again. Nothing is changed at the store's POS. Asks
 * once more before it removes anything.
 */
export default function RetakeDay({ shopId }: { shopId: string }) {
  const [filename, setFilename] = useState("");
  const [type, setType] = useState<"" | "Shift" | "Day">("");
  const [confirming, setConfirming] = useState(false);
  const [retake, { isLoading }] = useRetakeRetailerPosDayMutation();

  const name = filename.trim();
  const valid = PERIOD_FILE.test(name);

  const run = async () => {
    try {
      const out = await retake({
        shopId,
        filename: name,
        ...(type ? { periodType: type } : {}),
      }).unwrap();

      toast.success(
        `${out.filename}: Retwho's copy was removed (${sum(out.removed)} records). The connector will send it again.`,
      );
      setConfirming(false);
      setFilename("");
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Could not take this period again."),
      );
      setConfirming(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <RotateCcw className="size-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">
            Take one day again
          </h3>
          <p className="mt-0.5 max-w-xl text-xs text-muted-foreground">
            If a stored day looks wrong, Retwho forgets its own copy of that one
            day and the connector sends it again. Nothing is changed or deleted
            at the store&apos;s POS.
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end">
        <div>
          <label
            htmlFor="retake-period-file"
            className="mb-1 block text-xs font-medium text-foreground"
          >
            Period file name
          </label>
          <Input
            id="retake-period-file"
            // Not a login field: keeps the browser from filling in an email
            name="pos-period-file"
            type="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={filename}
            onValueChange={(value) => {
              setFilename(value);
              setConfirming(false);
            }}
            placeholder="e.g. 2026-12-09.860"
            aria-invalid={name !== "" && !valid}
          />
          <p
            className={
              name !== "" && !valid
                ? "mt-1 text-xs text-destructive"
                : "mt-1 text-xs text-muted-foreground"
            }
          >
            {name !== "" && !valid
              ? "It looks like a date, a dot and a number: 2026-12-09.860"
              : "The day, a dot, then the POS number. You can copy it from the POS."}
          </p>
        </div>

        <div>
          <label
            htmlFor="retake-period-type"
            className="mb-1 block text-xs font-medium text-foreground"
          >
            Shift or Day
          </label>
          <select
            id="retake-period-type"
            value={type}
            onChange={(event) => {
              setType(event.target.value as "" | "Shift" | "Day");
              setConfirming(false);
            }}
            className="h-10 w-full rounded-md border border-border bg-background px-2 text-sm text-foreground"
          >
            <option value="">Not sure</option>
            <option value="Shift">Shift</option>
            <option value="Day">Day</option>
          </select>
          <p className="mt-1 text-xs text-muted-foreground">
            If unsure, Retwho finds it by the file name.
          </p>
        </div>

        {!confirming && (
          <div className="sm:pb-[22px]">
            <Button
              variant="outline"
              disabled={!valid}
              onClick={() => setConfirming(true)}
            >
              Take again…
            </Button>
          </div>
        )}
      </div>

      {confirming && (
        <div className="mt-3 rounded-md bg-warning/10 p-3">
          <p className="text-xs text-foreground">
            Retwho will remove its own copy of <b>{name}</b>
            {type ? ` (${type})` : ""}: its reports, sales and fuel figures. The
            connector then sends them again, which can take a few minutes. The
            store&apos;s POS is not touched.
          </p>
          <div className="mt-2 flex gap-2">
            <Button
              size="sm"
              variant="outline"
              loading={isLoading}
              onClick={run}
            >
              Yes, take it again
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
