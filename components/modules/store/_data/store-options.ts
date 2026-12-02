import type { SelectOption } from "@/components/ui/select/Select";

import type { Store, StoreStatus, StoreType } from "../_types/store.types";

export const STORE_TYPE_LABELS: Record<
  StoreType,
  { one: string; many: string }
> = {
  wholesaler: { one: "Wholesaler", many: "Wholesalers" },
  retailer: { one: "Retailer", many: "Retailers" },
};

/**
 * One filter over both switches, because that is how an admin thinks of it:
 * is the store trading, switched off by its owner, or suspended by us.
 */
export const STORE_FILTER_OPTIONS: SelectOption[] = [
  { value: "all", label: "All Status" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "suspended", label: "Suspended" },
];

/** Statuses the edit form may set on the store itself. */
export const STORE_STATUS_OPTIONS: SelectOption[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "blocked", label: "Blocked" },
];

/** What the table shows: suspension wins, then the store's own status. */
export function storeDisplayStatus(
  store: Pick<Store, "status" | "adminStatus">,
): {
  label: string;
  className: string;
} {
  if (store.adminStatus === "suspended") {
    return {
      label: "Suspended",
      className: "bg-destructive/10 text-destructive",
    };
  }
  const styles: Record<StoreStatus, { label: string; className: string }> = {
    active: { label: "Active", className: "bg-success/10 text-success" },
    inactive: { label: "Inactive", className: "bg-warning/10 text-warning" },
    blocked: {
      label: "Blocked",
      className: "bg-destructive/10 text-destructive",
    },
  };
  return styles[store.status] ?? styles.inactive;
}

export const fmtMoney = (value?: number | null) =>
  (value ?? 0).toLocaleString("en-US", { style: "currency", currency: "USD" });

export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    date,
  );
}

export const US_STATES: SelectOption[] = [
  ["AL", "Alabama"],
  ["AK", "Alaska"],
  ["AZ", "Arizona"],
  ["AR", "Arkansas"],
  ["CA", "California"],
  ["CO", "Colorado"],
  ["CT", "Connecticut"],
  ["DE", "Delaware"],
  ["DC", "District of Columbia"],
  ["FL", "Florida"],
  ["GA", "Georgia"],
  ["HI", "Hawaii"],
  ["ID", "Idaho"],
  ["IL", "Illinois"],
  ["IN", "Indiana"],
  ["IA", "Iowa"],
  ["KS", "Kansas"],
  ["KY", "Kentucky"],
  ["LA", "Louisiana"],
  ["ME", "Maine"],
  ["MD", "Maryland"],
  ["MA", "Massachusetts"],
  ["MI", "Michigan"],
  ["MN", "Minnesota"],
  ["MS", "Mississippi"],
  ["MO", "Missouri"],
  ["MT", "Montana"],
  ["NE", "Nebraska"],
  ["NV", "Nevada"],
  ["NH", "New Hampshire"],
  ["NJ", "New Jersey"],
  ["NM", "New Mexico"],
  ["NY", "New York"],
  ["NC", "North Carolina"],
  ["ND", "North Dakota"],
  ["OH", "Ohio"],
  ["OK", "Oklahoma"],
  ["OR", "Oregon"],
  ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"],
  ["SC", "South Carolina"],
  ["SD", "South Dakota"],
  ["TN", "Tennessee"],
  ["TX", "Texas"],
  ["UT", "Utah"],
  ["VT", "Vermont"],
  ["VA", "Virginia"],
  ["WA", "Washington"],
  ["WV", "West Virginia"],
  ["WI", "Wisconsin"],
  ["WY", "Wyoming"],
].map(([value, label]) => ({ value, label: `${label} (${value})` }));
