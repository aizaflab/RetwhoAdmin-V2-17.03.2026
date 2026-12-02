"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button/Button";

/**
 * One On/Off switch with its words. Turning it ON asks once more first, because
 * what it allows changes real data at a POS; turning it OFF is one click.
 */
export default function PosSwitchLine({
  label,
  hint,
  allowed,
  canChange,
  confirming,
  saving,
  warning,
  onAsk,
  onCancel,
  onSave,
}: {
  label: string;
  hint: string;
  allowed: boolean;
  canChange: boolean;
  confirming: boolean;
  saving: boolean;
  warning: string;
  onAsk: () => void;
  onCancel: () => void;
  onSave: (allow: boolean) => void;
}) {
  return (
    <div className="rounded-md bg-muted/40 px-2.5 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-xs font-medium text-foreground">
            {label}
          </span>
          <span className="block text-[11px] text-muted-foreground">
            {hint}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-[11px] font-medium",
              allowed
                ? "bg-warning/15 text-warning-foreground"
                : "bg-success/10 text-success",
            )}
          >
            {allowed ? "On" : "Off"}
          </span>
          {canChange &&
            !confirming &&
            (allowed ? (
              <Button
                size="sm"
                variant="outline"
                loading={saving}
                onClick={() => onSave(false)}
              >
                Turn off
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={onAsk}>
                Turn on…
              </Button>
            ))}
        </span>
      </div>

      {confirming && (
        <div className="mt-2 rounded-md bg-warning/10 p-2">
          <p className="text-[11px] text-foreground">{warning}</p>
          <div className="mt-2 flex gap-2">
            <Button
              size="sm"
              variant="outline"
              loading={saving}
              onClick={() => onSave(true)}
            >
              Yes, turn on
            </Button>
            <Button size="sm" variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
