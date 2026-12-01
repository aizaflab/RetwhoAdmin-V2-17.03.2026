// ─── Newsletter Module Types ──────────────────────────────────────────────────
// Mirrors the `/newsletter` API — addresses that signed up on the website.

export type SubscriberStatus = "subscribed" | "unsubscribed";

/** Where the address was entered. `admin` = added from this panel. */
export type SubscriberSource =
  | "website"
  | "footer"
  | "popup"
  | "blog"
  | "admin";

export interface Subscriber {
  _id: string;
  email: string;
  name?: string | null;
  status: SubscriberStatus;
  source: SubscriberSource;
  subscribedAt: string;
  unsubscribedAt?: string | null;
  /** Whether the welcome email went out on the latest (re)subscribe. */
  welcomeEmailSent?: boolean;
  /** The admin who added it by hand, if any. */
  addedBy?: { _id: string; name?: string; email?: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriberCreatePayload {
  email: string;
  name?: string;
}

export interface SubscriberUpdatePayload {
  status?: SubscriberStatus;
  name?: string | null;
}

export interface SubscriberListMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

export interface SubscriberListQuery {
  page?: number;
  limit?: number;
  searchTerm?: string;
  status?: SubscriberStatus;
  source?: SubscriberSource;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface SubscriberListResult {
  subscribers: Subscriber[];
  meta: SubscriberListMeta;
}

/** `GET /newsletter/stats` — over every subscriber. */
export interface SubscriberStats {
  totalSubscribers: number;
  activeSubscribers: number;
  unsubscribed: number;
  newThisMonth: number;
  unsubscribedThisMonth: number;
  bySource: { source: SubscriberSource; count: number }[];
}
