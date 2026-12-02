import type { SelectOption } from "@/components/ui/select/Select";

import type {
  SubscriberSource,
  SubscriberStatus,
} from "../_types/newsletter.types";

export const SUBSCRIBER_STATUS_LABELS: Record<SubscriberStatus, string> = {
  subscribed: "Subscribed",
  unsubscribed: "Unsubscribed",
};

export const SUBSCRIBER_STATUS_FILTER_OPTIONS: SelectOption[] = [
  { label: "All Status", value: "all" },
  { label: "Subscribed", value: "subscribed" },
  { label: "Unsubscribed", value: "unsubscribed" },
];

export const SUBSCRIBER_SOURCE_LABELS: Record<SubscriberSource, string> = {
  website: "Website",
  footer: "Footer",
  popup: "Popup",
  blog: "Blog",
  admin: "Added by admin",
};

export const SUBSCRIBER_SOURCE_FILTER_OPTIONS: SelectOption[] = [
  { label: "All Sources", value: "all" },
  ...(Object.keys(SUBSCRIBER_SOURCE_LABELS) as SubscriberSource[]).map(
    (value) => ({ value, label: SUBSCRIBER_SOURCE_LABELS[value] }),
  ),
];

export const SUBSCRIBER_STATUS_STYLES: Record<SubscriberStatus, string> = {
  subscribed: "bg-success/10 text-success",
  unsubscribed: "bg-muted text-muted-foreground",
};

export function subscriberStatusStyle(status: string): string {
  return (
    SUBSCRIBER_STATUS_STYLES[status as SubscriberStatus] ??
    SUBSCRIBER_STATUS_STYLES.unsubscribed
  );
}

export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    date,
  );
}
