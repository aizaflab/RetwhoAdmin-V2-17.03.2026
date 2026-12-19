"use client";

import { useState } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";

import { getApiErrorMessage } from "@/lib/apiError";
import { Button } from "@/components/ui/button/Button";
import { Input } from "@/components/ui/input/Input";
import SimpleSelect from "@/components/ui/select/SimpleSelect";
import { useRetakeRetailerPosDayMutation } from "@/featured/retailer-pos/retailerPosApiSlice";

// "Not sure" lets Retwho find the period by its file name
const PERIOD_TYPES = [
  { value: "", label: "Not sure" },
  { value: "Shift", label: "Shift" },
  { value: "Day", label: "Day" },
];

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
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <RotateCcw className="size-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">
            Take one day again
          </h3>
          <p className="text-xs text-muted-foreground">
            Retwho forgets its own copy of that day and the connector sends it
            again. Nothing changes at the POS.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-md border border-border/60 bg-muted/30 p-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_auto] sm:items-end">
          <div>
            <label
              htmlFor="retake-period-file"
              className="mb-1.5 block text-xs font-medium text-foreground"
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
              className="bg-card"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-foreground">
              Shift or Day
            </span>
            <SimpleSelect
              options={PERIOD_TYPES}
              value={type}
              onChange={(value) => {
                setType(value as "" | "Shift" | "Day");
                setConfirming(false);
              }}
              placeholder="Not sure"
              className="h-10 rounded-md bg-card"
            />
          </div>

          <Button
            variant="outline"
            className="h-10"
            disabled={!valid || confirming}
            onClick={() => setConfirming(true)}
          >
            Take again…
          </Button>
        </div>

        <p
          className={
            name !== "" && !valid
              ? "mt-2 text-[11px] text-destructive"
              : "mt-2 text-[11px] text-muted-foreground"
          }
        >
          {name !== "" && !valid
            ? "It looks like a date, a dot and a number: 2026-12-09.860"
            : "The day, a dot, then the POS number, as the POS shows it. Not sure if it is a Shift or a Day? Retwho finds it by the name."}
        </p>
      </div>

      {confirming && (
        <div className="mt-3 rounded-md border border-warning/30 border-l-2 border-l-warning bg-warning/5 p-3">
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
