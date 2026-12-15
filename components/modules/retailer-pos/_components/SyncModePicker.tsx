"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export interface SyncPickerOption {
  value: string;
  label: string;
  text: string;
}

/**
 * Pick one of a few ways SyncDesk can run. Cards you can read, not a drop-down:
 * the choice decides whether data moves by itself, so its meaning is on show.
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
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "grid grid-cols-1 gap-2",
        options.length > 3 ? "md:grid-cols-2" : "md:grid-cols-3",
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-lg border p-3 text-left transition-colors",
              disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer",
              selected
                ? "border-primary bg-primary/5"
                : "border-border bg-background hover:border-primary/40",
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-foreground">
                {option.label}
              </span>
              {selected && <Check className="size-4 text-primary" />}
            </span>
            <span className="mt-1 block text-[11px] text-muted-foreground">
              {option.text}
            </span>
          </button>
        );
      })}
    </div>
  );
}
