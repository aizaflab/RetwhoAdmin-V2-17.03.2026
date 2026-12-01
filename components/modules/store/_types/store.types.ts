// ─── Store Module Types ───────────────────────────────────────────────────────
// Mirrors the admin side of `/shop` — wholesaler and retailer stores.

export type StoreType = "wholesaler" | "retailer";

/** The store's own state. */
export type StoreStatus = "active" | "inactive" | "blocked";

/**
 * Retwho's switch, set only from this panel. A suspended store cannot be
 * entered, managed, connected to or ordered from.
 */
export type StoreAdminStatus = "active" | "suspended";

export interface StoreAsset {
  url: string;
  publicId: string;
}

export interface StoreOwner {
  _id: string;
  name: string;
  email: string;
  phoneNumber?: string;
}

/** A row as returned by `GET /shop` — the store plus what it amounts to. */
export interface Store {
  _id: string;
  businessType: StoreType;
  companyName: string;
  dbaName: string;
  email: string;
  phoneNumber?: string;
  streetAddress?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  address?: string;
  fein: string;
  resaleNumber?: string;
  tobaccoLicense?: string;
  tobaccoLicenseDocs?: StoreAsset[];
  foodLicense?: string;
  foodLicenseDocs?: StoreAsset[];
  image?: StoreAsset;
  status: StoreStatus;
  adminStatus: StoreAdminStatus;
  adminStatusReason?: string | null;
  adminStatusChangedAt?: string | null;
  /** Populated on `GET /shop/:id` only. */
  adminStatusChangedBy?: { _id: string; name?: string; email?: string } | null;
  owner?: StoreOwner;
  staffCount: number;
  partnerCount: number;
  productCount: number;
  orderCount: number;
  /** Value of its orders, cancelled excluded. */
  orderValue: number;
  lastOrderAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `PATCH /shop/:id` — the address parts go together or not at all. */
export interface StoreUpdatePayload {
  companyName?: string;
  dbaName?: string;
  email?: string;
  phoneNumber?: string;
  streetAddress?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  fein?: string;
  resaleNumber?: string;
  tobaccoLicense?: string;
  foodLicense?: string;
  status?: StoreStatus;
}

export interface StoreAdminStatusPayload {
  adminStatus: StoreAdminStatus;
  /** Required to suspend — the owner is shown it. */
  reason?: string;
}

export interface StoreListMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

export interface StoreListQuery {
  businessType: StoreType;
  page?: number;
  limit?: number;
  searchTerm?: string;
  status?: StoreStatus;
  adminStatus?: StoreAdminStatus;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface StoreListResult {
  stores: Store[];
  meta: StoreListMeta;
}

/** `GET /shop/stats?businessType=` */
export interface StoreStats {
  totalStores: number;
  /** Trading: own status active and not suspended. */
  activeStores: number;
  inactiveStores: number;
  suspendedStores: number;
  newThisMonth: number;
  storesWithProducts: number;
}
