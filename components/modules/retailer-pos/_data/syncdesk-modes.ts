import { Eye, PauseCircle, Zap, type LucideIcon } from "lucide-react";

import type { SyncMode, SyncModeSource } from "../_types/retailer-pos.types";

/**
 * The three ways SyncDesk can run for a store. The same words are used on the
 * store's own screen in Retwho Market, so the Super Admin and the retailer read
 * the same thing.
 */
export const SYNC_MODE_META: Record<
  SyncMode,
  { label: string; short: string; text: string; badge: string }
> = {
  auto: {
    label: "Auto",
    short: "Moves by itself, both ways",
    text: "What the retailer adds or changes goes to the POS by itself, and what the POS adds or changes comes into Retwho by itself.",
    badge: "bg-primary/10 text-primary",
  },
  review: {
    label: "Review",
    short: "The retailer decides",
    text: "Nothing moves by itself. The retailer sees what came from the POS and what Retwho has not sent yet, and syncs it when ready.",
    badge: "bg-warning/15 text-warning-foreground",
  },
  off: {
    label: "Off",
    short: "Nothing moves",
    text: "Nothing moves in either direction, and the retailer cannot sync. What the POS sends is acknowledged and not kept.",
    badge: "bg-muted text-muted-foreground",
  },
};

export const SYNC_MODES: SyncMode[] = ["auto", "review", "off"];

/** The icon shown next to each mode in the pickers. */
export const SYNC_MODE_ICON: Record<SyncMode, LucideIcon> = {
  auto: Zap,
  review: Eye,
  off: PauseCircle,
};

/** Where a store's mode comes from, in a few words. */
export const SYNC_SOURCE_LABEL: Record<SyncModeSource, string> = {
  shop: "its own choice",
  global: "follows all stores",
  default: "default (no choice made yet)",
};
