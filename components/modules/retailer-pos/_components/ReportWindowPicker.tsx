"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input/Input";

import type { ReportKind, ReportWindow } from "../_types/retailer-pos.types";

interface ReportWindowPickerProps {
  value: ReportWindow;
  onChange: (value: ReportWindow) => void;
  disabled?: boolean;
}

const MAX_DAYS = 120;

const DAY_PRESETS = [2, 7, 15, 30];

const KIND_CHOICES: {
  label: string;
  hint: string;
  kinds: ReportKind[];
}[] = [
  {
    label: "Shifts and Days",
    hint: "Both: every shift, and the whole day.",
    kinds: ["shift", "day"],
  },
  {
    label: "Shifts only",
    hint: "Each shift on its own.",
    kinds: ["shift"],
  },
  {
    label: "Days only",
    hint: "The whole business day, as one.",
    kinds: ["day"],
  },
];

const sameKinds = (a: ReportKind[] | undefined, b: ReportKind[]) =>
  !!a && a.length === b.length && b.every((kind) => a.includes(kind));

/** The words for a chosen history. */
export const describeWindow = (window: ReportWindow | null | undefined) => {
  const what = window?.kinds?.length
    ? window.kinds.length === 2
      ? "shifts and days"
      : window.kinds[0] === "shift"
        ? "shifts"
        : "days"
    : null;

  if (window?.periods) {
    return `the last ${window.periods} ${window.periods === 1 ? "period" : "periods"}`;
  }

  if (window?.days) {
    return `the last ${window.days} ${window.days === 1 ? "day" : "days"}${what ? `: ${what}` : ""}`;
  }

  return "all the history the POS has";
};

const CHIP =
  "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const chipClass = (active: boolean) =>
  cn(
    CHIP,
    active
      ? "border-primary bg-primary/10 text-primary"
      : "border-border text-muted-foreground hover:text-foreground",
  );

/**
 * How much report history to bring in once the POS is connected: which periods
 * (Shifts, Days, or both) and how far back (2, 7, 15, 30 days, or any number up
 * to 120). The reports are read for that history only, newest first.
 */
export default function ReportWindowPicker({
  value,
  onChange,
  disabled,
}: ReportWindowPickerProps) {
  const kinds: ReportKind[] = value.kinds?.length
    ? value.kinds
    : ["shift", "day"];
  const isPreset = !!value.days && DAY_PRESETS.includes(value.days);
  const [custom, setCustom] = useState(false);
  const [days, setDays] = useState("");

  const showCustom = custom || (!!value.days && !isPreset);

  const set = (next: Partial<ReportWindow>) =>
    onChange({ days: value.days ?? 7, kinds, ...next });

  const handleDays = (text: string) => {
    setDays(text);

    const parsed = Math.floor(Number(text));

    if (Number.isFinite(parsed) && parsed >= 1) {
      set({ days: Math.min(parsed, MAX_DAYS) });
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1 text-sm font-medium text-foreground">
          Which reports?
        </p>
        <p className="mb-2 text-xs text-muted-foreground">
          A <strong>Shift</strong> is one cashier&apos;s turn at the till. A{" "}
          <strong>Day</strong> is the whole business day. Choose what to save in
          Retwho.
        </p>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {KIND_CHOICES.map((choice) => {
            const active = sameKinds(kinds, choice.kinds);

            return (
              <button
                key={choice.label}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                title={choice.hint}
                onClick={() => set({ kinds: choice.kinds })}
                className={chipClass(active)}
              >
                {choice.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-foreground">
          How far back?
        </p>
        <p className="mb-2 text-xs text-muted-foreground">
          The POS reports (sales, departments, fuel, tax and so on) for this
          history are saved in Retwho after the departments and products. The
          newest are read first.
        </p>

        <div className="flex flex-wrap gap-2" role="radiogroup">
          {DAY_PRESETS.map((preset) => {
            const active = !showCustom && value.days === preset;

            return (
              <button
                key={preset}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => {
                  setCustom(false);
                  set({ days: preset });
                }}
                className={chipClass(active)}
              >
                Last {preset} days
              </button>
            );
          })}
          <button
            type="button"
            role="radio"
            aria-checked={showCustom}
            disabled={disabled}
            onClick={() => {
              setCustom(true);
              if (days) handleDays(days);
            }}
            className={chipClass(showCustom)}
          >
            Other number of days
          </button>
        </div>

        {showCustom && (
          <div className="mt-2 flex items-center gap-2">
            <Input
              type="number"
              min={1}
              max={MAX_DAYS}
              inputMode="numeric"
              value={days}
              onChange={(e) => handleDays(e.target.value)}
              placeholder="e.g. 10"
              disabled={disabled}
              className="w-28 bg-transparent"
            />
            <span className="text-xs text-muted-foreground">
              days (1 to {MAX_DAYS})
            </span>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Reading {describeWindow({ ...value, kinds })}.
      </p>
    </div>
  );
}
