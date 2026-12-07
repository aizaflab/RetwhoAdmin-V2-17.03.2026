/** `GET /admin/retailer-pos/:shopId`: where the store's POS data comes from. */
export interface PosConnection {
  /**
   * own: the store's own POS; default: the server's shared panel (the store has
   * not connected one); none: nothing to read from.
   */
  mode: "own" | "default" | "none";
  connected: boolean;
  name: string | null;
  status: string | null;
  lastConnectedAt: string | null;
  lastError: string | null;
  /** The last four characters of the saved key, never the key. */
  licenseHint: string | null;
  /** The server has a POS panel ID to connect with. */
  panelConfigured: boolean;
  canManage: boolean;
  catalogRunId?: string | null;
}

export type ReportKind = "shift" | "day";

/**
 * How much report history to read: the last `days` days (up to 120), of the
 * `kinds` chosen: Shifts, Days, or both. `periods` is what older connects chose.
 */
export interface ReportWindow {
  days?: number;
  periods?: number;
  kinds?: ReportKind[];
}

/** `GET .../reports`: the read of the reports. */
export interface ReportImport {
  status: "idle" | "running" | "done" | "failed";
  window: ReportWindow | null;
  startedAt: string | null;
  finishedAt: string | null;
  /** Periods the POS has closed inside the chosen history. */
  total: number;
  /** Of those, how many are read in full. */
  done: number;
  error: string | null;
}

export type CatalogType = "department" | "product";

export interface CatalogCounts {
  read: number;
  created: number;
  updated: number;
  linked: number;
  skipped: number;
  failed: number;
}

/** One read of the POS departments and products. */
export interface CatalogRun {
  _id: string;
  status:
    | "running"
    | "done"
    | "done_with_errors"
    | "cancelled"
    | "failed"
    | "interrupted";
  startedAt: string;
  finishedAt?: string;
  current?: { type: CatalogType; page: number; totalPages: number };
  counts: Record<CatalogType, CatalogCounts>;
  /** The records set aside, and why (the first ones only). */
  errors?: { type: CatalogType; key: string; reason: string }[];
  error?: string;
}

export type PosState = "connected" | "attention" | "shared" | "none";

/** One retailer in the overview, and where its POS stands. */
export interface RetailerPosRow {
  shopId: string;
  companyName: string;
  dbaName: string | null;
  email: string | null;
  city: string | null;
  state: string | null;
  posState: PosState;
  posName: string | null;
  lastConnectedAt: string | null;
  lastError: string | null;
  reports: { status: string; done: number; total: number } | null;
  window: ReportWindow | null;
  lastReadAt: string | null;
}

/** `GET /admin/retailer-pos`: the summary over every retailer, and one page. */
export interface RetailerPosOverview {
  summary: Record<PosState, number> & { total: number };
  /** Whether a store with no POS of its own reads the shared default panel. */
  sharedPanel: boolean;
  rows: RetailerPosRow[];
  meta: { page: number; limit: number; total: number; totalPage: number };
}

export interface RetailerPosOverviewQuery {
  page: number;
  limit: number;
  searchTerm?: string;
  status: PosState | "all";
}

/** `GET .../stored`: what is saved in Retwho so far. */
export interface StoredPos {
  periods: {
    total: number;
    complete: number;
    partial: number;
    pending: number;
    firstDate: string | null;
    lastDate: string | null;
  };
  rollups: number;
  storage?: { usedMb?: number; budgetMb?: number } | null;
}

/** `GET /admin/retailer-pos/:shopId/write-policy`: what Retwho may do at this store's POS. */
export interface PosWritePolicy {
  /** The server lock: while true, nothing can reach any POS, whatever is set. */
  lockedDelete: boolean;
  lockedUpdate: boolean;
  /** The Super Admin's switch for ALL stores (false until turned on). */
  globalDelete: boolean;
  globalUpdate: boolean;
  /** The Super Admin's switch for THIS store (false until turned on). */
  allowDelete: boolean;
  allowUpdate: boolean;
  /** What really applies: both the lock and the store say yes. */
  canDelete: boolean;
  canUpdate: boolean;
  changedAt: string | null;
  globalChangedAt: string | null;
  /** Only the Super Admin can change it. */
  canChange: boolean;
}

/** `GET /admin/retailer-pos/write-policy`: the same two switches for ALL stores. */
export interface GlobalPosWritePolicy {
  allowDelete: boolean;
  allowUpdate: boolean;
  changedAt: string | null;
  lockedDelete: boolean;
  lockedUpdate: boolean;
  canChange: boolean;
}
