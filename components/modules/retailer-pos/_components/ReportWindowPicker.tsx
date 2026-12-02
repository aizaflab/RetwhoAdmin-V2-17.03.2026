"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input/Input";

import type { ReportWindow } from "../_types/retailer-pos.types";

interface ReportWindowPickerProps {
  value: ReportWindow;
  onChange: (value: ReportWindow) => void;
  disabled?: boolean;
}

const MAX_DAYS = 120;

const PRESETS: { label: string; value: ReportWindow }[] = [
  { label: "Last 2 shifts", value: { periods: 2 } },
  { label: "Last 7 days", value: { days: 7 } },
  { label: "Last 15 days", value: { days: 15 } },
  { label: "Last 30 days", value: { days: 30 } },
];

const same = (a: ReportWindow, b: ReportWindow) =>
  (a.days ?? 0) === (b.days ?? 0) && (a.periods ?? 0) === (b.periods ?? 0);

/** The words for a chosen history. */
export const describeWindow = (window: ReportWindow | null | undefined) => {
  if (window?.periods) {
    return `the last ${window.periods} ${window.periods === 1 ? "shift" : "shifts"}`;
  }

  if (window?.days) {
    return `the last ${window.days} ${window.days === 1 ? "day" : "days"}`;
  }

  return "all the history the POS has";
};

const CHIP =
  "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

/**
 * How much report history to bring in once the POS is connected: a few shifts,
 * or the last 7, 15 or 30 days, or any number of days. The reports are read for
 * that history only, newest first.
 */
export default function ReportWindowPicker({
  value,
  onChange,
  disabled,
}: ReportWindowPickerProps) {
  const isPreset = PRESETS.some((preset) => same(preset.value, value));
  const [custom, setCustom] = useState(false);
  const [days, setDays] = useState("");

  const showCustom = custom || !isPreset;

  const handleDays = (text: string) => {
    setDays(text);

    const parsed = Math.floor(Number(text));

    if (Number.isFinite(parsed) && parsed >= 1) {
      onChange({ days: Math.min(parsed, MAX_DAYS) });
    }
  };

  return (
    <div>
      <p className="mb-1 text-sm font-medium text-foreground">
        How much report history?
      </p>
      <p className="mb-2 text-xs text-muted-foreground">
        The POS reports (sales, departments, fuel, tax and so on) for this
        history are saved in Retwho after the departments and products. The
        newest are read first.
      </p>

      <div className="flex flex-wrap gap-2" role="radiogroup">
        {PRESETS.map((preset) => {
          const active = !custom && same(preset.value, value);

          return (
            <button
              key={preset.label}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => {
                setCustom(false);
                onChange(preset.value);
              }}
              className={cn(
                CHIP,
                active
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {preset.label}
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
          className={cn(
            CHIP,
            showCustom
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:text-foreground",
          )}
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

      <p className="mt-2 text-xs text-muted-foreground">
        Reading {describeWindow(value)}.
      </p>
    </div>
  );
}
