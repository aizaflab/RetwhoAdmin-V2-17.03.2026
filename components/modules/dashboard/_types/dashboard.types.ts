// ─── Dashboard Types ──────────────────────────────────────────────────────────
// Mirrors `/admin/dashboard`. Every `change` is the percent change against the
// same-length period just before the selected one; null = nothing to compare.

export interface DashboardRangeQuery {
  /** YYYY-MM-DD */
  from: string;
  /** YYYY-MM-DD, inclusive */
  to: string;
}

export interface DashboardOverview {
  range: { from: string; to: string; days: number };
  stores: {
    total: number;
    wholesalers: number;
    retailers: number;
    active: number;
    suspended: number;
    newInRange: number;
    change: number | null;
  };
  users: {
    total: number;
    active: number;
    newInRange: number;
    change: number | null;
  };
  orders: {
    count: number;
    value: number;
    averageValue: number;
    delivered: number;
    cancelled: number;
    open: number;
    countChange: number | null;
    valueChange: number | null;
    byStatus: { status: string; count: number }[];
  };
  commission: {
    earned: number;
    collected: number;
    outstanding: number;
    change: number | null;
  };
  products: { total: number; wholesaler: number; retailer: number };
  inbox: { newContacts: number; activeSubscribers: number };
}

export interface DashboardTrendPoint {
  /** YYYY-MM */
  month: string;
  orders: number;
  orderValue: number;
  commission: number;
  newWholesalers: number;
  newRetailers: number;
}

export type DashboardActivityType =
  | "store_joined"
  | "user_joined"
  | "order_placed"
  | "store_suspended"
  | "contact_message"
  | "newsletter_subscribed";

export interface DashboardActivityItem {
  type: DashboardActivityType;
  title: string;
  description?: string;
  at: string;
  link?: string;
}

export interface DashboardRecentOrder {
  _id: string;
  orderNumber: string;
  retailer?: { companyName?: string };
  wholesaler?: { companyName?: string };
  grandTotal: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
}

export interface DashboardTopWholesaler {
  shopId: string;
  orders: number;
  value: number;
  /** Distinct retailers that ordered. */
  retailers: number;
  shop?: {
    companyName: string;
    dbaName?: string;
    city?: string;
    state?: string;
  };
}

export interface DashboardActivityData {
  recentOrders: DashboardRecentOrder[];
  topWholesalers: DashboardTopWholesaler[];
  feed: DashboardActivityItem[];
}
