import type { SelectOption } from "@/components/ui/select/Select";

import type { ContactStatus } from "../_types/contact.types";

export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  new: "New",
  read: "Read",
  replied: "Replied",
  archived: "Archived",
};

/** Statuses an admin may set by hand. */
export const CONTACT_STATUS_OPTIONS: SelectOption[] = (
  Object.keys(CONTACT_STATUS_LABELS) as ContactStatus[]
).map((value) => ({ value, label: CONTACT_STATUS_LABELS[value] }));

/** The same list plus the "no filter" entry, for the table toolbar. */
export const CONTACT_STATUS_FILTER_OPTIONS: SelectOption[] = [
  { label: "All Status", value: "all" },
  ...CONTACT_STATUS_OPTIONS,
];

/** Tinted from the semantic tokens so both themes resolve from one source. */
export const CONTACT_STATUS_STYLES: Record<ContactStatus, string> = {
  new: "bg-primary/10 text-primary",
  read: "bg-warning/10 text-warning",
  replied: "bg-success/10 text-success",
  archived: "bg-muted text-muted-foreground",
};

export function contactStatusStyle(status: string): string {
  return (
    CONTACT_STATUS_STYLES[status as ContactStatus] ??
    CONTACT_STATUS_STYLES.archived
  );
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/** "just now", "5 min ago", "3 h ago", then a date. */
export function timeAgo(iso?: string | null): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const minutes = Math.round((Date.now() - then) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} d ago`;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(iso),
  );
}
