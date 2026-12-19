"use client";

import { AlertTriangle, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button/Button";

/**
 * Shown in place of a settings card whose data could not be read, so the
 * section stays on the page and can be loaded again instead of vanishing.
 */
export default function SettingCardError({
  icon: Icon,
  title,
  onRetry,
}: {
  icon: LucideIcon;
  title: string;
  onRetry: () => void;
}) {
  return (
    <section className="flex flex-col rounded-lg border border-border bg-card p-4">
      <header className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </span>
        <h3 className="pt-1.5 text-sm font-semibold text-foreground">
          {title}
        </h3>
      </header>

      <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-4 py-6 text-center">
        <AlertTriangle className="size-5 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">
          Could not load this setting.
        </p>
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </section>
  );
}
