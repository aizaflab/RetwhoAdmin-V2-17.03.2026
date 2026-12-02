"use client";

import { CircleHelp } from "lucide-react";

import { SimpleTooltip } from "@/components/ui/tooltip/Tooltip";

/** One button, what it does, step by step, and how safe it is. */
function Part({
  title,
  safe,
  steps,
}: {
  title: string;
  safe: string;
  steps: string[];
}) {
  return (
    <div>
      <p className="text-xs font-semibold text-foreground">{title}</p>
      <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-[11px] leading-snug text-muted-foreground">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="mt-1 text-[11px] font-medium text-foreground">{safe}</p>
    </div>
  );
}

const CONTENT = (
  <div className="w-72 space-y-3 whitespace-normal text-left">
    <Part
      title="1. Test connection"
      safe="Safe. Nothing is read, changed or deleted."
      steps={[
        "Logs in to the POS with the saved license key.",
        "Shows if the POS answers (Connected) or why it does not.",
        "Use it when the POS was offline, or before reading again.",
      ]}
    />
    <Part
      title="2. Disconnect"
      safe="Careful. The store needs its license key to connect again."
      steps={[
        "Closes the POS session and removes the saved license key.",
        "Marks the days already read as the old POS's (kept, not deleted).",
        "Departments and products stay in Retwho. Nothing is deleted at the POS.",
      ]}
    />
    <Part
      title="3. Connect a different POS"
      safe="Careful. New products are added next to the old ones."
      steps={[
        "You enter the new license key; it is tried at the POS first.",
        "If it works, it is saved (scrambled) and the old POS is set aside.",
        "Departments, then products, then reports are read from the new POS.",
        "Products with a UPC already here are left as they are. Old ones are kept.",
      ]}
    />
  </div>
);

/**
 * A small “?” that explains the three buttons of the connection card when the
 * mouse rests on it (or when it is focused with the keyboard).
 */
export default function PosButtonsHelp() {
  return (
    <SimpleTooltip
      content={CONTENT}
      position="top"
      delayDuration={150}
      contentClassName="max-w-none p-3"
    >
      <button
        type="button"
        aria-label="What do these buttons do?"
        className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
      >
        <CircleHelp className="size-4" />
      </button>
    </SimpleTooltip>
  );
}
