"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";

import { cn } from "@/lib/utils";

import type { CatalogRun } from "../_types/retailer-pos.types";

interface Explained {
  title: string;
  why: string;
  fix: string;
  /** Who can put it right. */
  who: "POS" | "Retwho" | "Retry";
}

/** What the server said, in words a person can act on. */
export const explainSetAside = (reason: string): Explained => {
  const text = reason.toLowerCase();

  if (
    text.includes("same upc is listed again") ||
    text.includes("same upc and modifier")
  ) {
    return {
      title: "Same barcode and modifier listed twice at the POS",
      why: "The POS lists this exact barcode with this exact modifier more than once. Retwho keeps one product for each barcode and modifier, so only the first one came in. (The same barcode with a different modifier is a different product and does come in.)",
      fix: "Nothing is lost. If they are really different items, give them different modifiers at the POS.",
      who: "POS",
    };
  }

  if (text.includes("description")) {
    return {
      title: "Item has no name at the POS",
      why: "The POS item has no description, and a product in Retwho needs a name.",
      fix: "Add a name to the item at the POS, then press “Read departments & products” again.",
      who: "POS",
    };
  }

  if (text.includes("e11000") && text.includes("sku")) {
    return {
      title: "Product number was taken at the same moment",
      why: "Two products asked for the same product number (SKU) at the same time.",
      fix: "Press “Read departments & products” again. Only the missing ones come in.",
      who: "Retry",
    };
  }

  if (text.includes("barcode is already used")) {
    return {
      title: "Barcode already used by another product",
      why: "Another product in this store already has this barcode.",
      fix: "Change or remove the barcode on one of them, then read again.",
      who: "Retwho",
    };
  }

  if (
    text.includes("unavailable") ||
    text.includes("timeout") ||
    text.includes("did not respond")
  ) {
    return {
      title: "The POS did not answer",
      why: "The POS was busy or offline for this record.",
      fix: "Make sure the POS is on and online, then press “Read departments & products” again.",
      who: "Retry",
    };
  }

  return {
    title: "Could not be brought in",
    why: reason,
    fix: "Press “Read departments & products” again. If it comes back, send this message to support.",
    who: "Retry",
  };
};

const WHO: Record<Explained["who"], string> = {
  POS: "Fix at the POS",
  Retwho: "Fix in Retwho",
  Retry: "Try again",
};

const SHOWN = 8;

function Group({
  explained,
  items,
}: {
  explained: Explained;
  items: { type: string; key: string }[];
}) {
  const [all, setAll] = useState(false);
  const list = all ? items : items.slice(0, SHOWN);

  return (
    <li className="rounded-md border border-border/60 bg-muted/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">
          {explained.title}
        </p>
        <span className="flex items-center gap-2 text-[11px]">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-medium",
              explained.who === "Retry"
                ? "bg-primary/10 text-primary"
                : "bg-warning/15 text-foreground",
            )}
          >
            {WHO[explained.who]}
          </span>
          <span className="rounded-full bg-card px-2 py-0.5 font-medium tabular-nums text-foreground ring-1 ring-border/60">
            {items.length}
          </span>
        </span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{explained.why}</p>
      <p className="mt-1 text-xs text-foreground">
        <span className="font-medium">What to do: </span>
        {explained.fix}
      </p>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {list.map((item) => (
          <span
            key={`${item.type}-${item.key}`}
            className="rounded-sm border border-border/60 bg-card px-1.5 py-0.5 font-mono text-[11px] text-foreground"
            title={item.type}
          >
            {item.key}
          </span>
        ))}
      </div>

      {items.length > SHOWN && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          {all ? (
            <>
              Show fewer <ChevronUp className="size-3" />
            </>
          ) : (
            <>
              Show all {items.length} <ChevronDown className="size-3" />
            </>
          )}
        </button>
      )}
    </li>
  );
}

/**
 * The records the read of the POS set aside, grouped by the reason, each group
 * with what went wrong and who can put it right. Shown under the progress.
 */
export default function SetAsideRecords({ run }: { run?: CatalogRun }) {
  const errors = run?.errors ?? [];

  if (!run || !errors.length) return null;

  const groups = new Map<
    string,
    { explained: Explained; items: typeof errors }
  >();

  for (const error of errors) {
    const explained = explainSetAside(error.reason);
    const group = groups.get(explained.title) ?? { explained, items: [] };

    group.items.push(error);
    groups.set(explained.title, group);
  }

  const failed =
    (run.counts?.department?.failed ?? 0) + (run.counts?.product?.failed ?? 0);

  return (
    <div className="mt-4 rounded-lg border border-border border-l-2 border-l-warning bg-card p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-warning/15 text-warning">
          <Info className="size-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {failed.toLocaleString("en-US")} records were set aside
          </h3>
          <p className="text-xs text-muted-foreground">
            Everything else came in. These could not, for the reasons below.
            {errors.length < failed &&
              ` Showing the first ${errors.length.toLocaleString("en-US")}.`}
          </p>
        </div>
      </div>

      <ul className="mt-3 space-y-2">
        {[...groups.values()].map(({ explained, items }) => (
          <Group key={explained.title} explained={explained} items={items} />
        ))}
      </ul>
    </div>
  );
}
