"use client";

import { Info, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface SyncPickerOption {
  value: string;
  label: string;
  /** What the option does, shown under the picker while it is chosen. */
  text: string;
  /** A few bold words in front of `text`. */
  lead?: string;
  icon?: LucideIcon;
}

/**
 * Pick one of a few ways SyncDesk can run: a segmented control, with what the
 * chosen way does written out under it, since the choice decides whether data
 * moves by itself.
 */
export default function SyncModePicker({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  options: SyncPickerOption[];
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const chosen = options.find((option) => option.value === value);

  return (
    <div>
      <div
        role="radiogroup"
        aria-label={label}
        className={cn(
          "grid gap-1 rounded-md border border-border/60 bg-muted/30 p-1",
          options.length > 3 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3",
        )}
      >
        {options.map((option) => {
          const selected = option.value === value;
          const Icon = option.icon;

          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-sm px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer",
                selected
                  ? "bg-card text-foreground shadow-xs ring-1 ring-border/60"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {Icon && <Icon className="size-3.5 shrink-0" />}
              {option.label}
            </button>
          );
        })}
      </div>

      {chosen && (
        <div className="mt-2 flex items-start gap-2 rounded-md border border-border/60 bg-muted/30 px-3 py-2.5">
          <Info className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            {chosen.lead && (
              <span className="font-medium text-foreground">
                {chosen.lead}.{" "}
              </span>
            )}
            {chosen.text}
          </p>
        </div>
      )}
    </div>
  );
}
