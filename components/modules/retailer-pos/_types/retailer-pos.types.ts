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
  /** How this store moves departments and products (null: not known). */
  syncDesk: {
    mode: SyncMode;
    source: SyncModeSource;
    shopMode: SyncMode | null;
  } | null;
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

/** One piece of work a pushing connector reported (and Retwho counted). */
export interface PushSession {
  sessionId: string;
  kind: "backfill" | "catalog" | "close" | "resync" | null;
  /** `offline`: it was running, then went quiet for 5 minutes. */
  status: "running" | "done" | "failed" | "cancelled" | "offline";
  step: string | null;
  connectorVersion: string | null;
  startedAt: string;
  lastSeenAt: string;
  finishedAt: string | null;
  /** What the connector says it plans to read (0: it did not say). */
  plan: {
    departments: number;
    products: number;
    periods: number;
    reports: number;
    fromDate: string | null;
  };
  /** What the connector says it has read from the POS so far. */
  done: {
    departments: number;
    products: number;
    periods: number;
    reports: number;
  };
  /** What Retwho counted as saved, kept as it was, or refused. */
  counts: Record<string, number>;
  error: string | null;
  recentErrors: { at: string; what: string; error: string }[];
}

/** What the admin sees about a shop whose connector pushes its data. */
export interface PushStatus {
  /** True once the connector has pushed in the last 30 days. */
  pushing: boolean;
  pushedAt: string | null;
  connector: {
    lastSeenAt: string | null;
    version: string | null;
    online: boolean;
  };
  openSession: PushSession | null;
  sessions: PushSession[];
  /** Everything the connector has brought in, counted with or without a session. */
  totals?: { since: string | null; counts: Record<string, number> };
  /** The latest calls of the connector, newest first. */
  calls?: PushCall[];
}

/** One call of the connector that carried data. */
export interface PushCall {
  at: string;
  /** e.g. `POST /departments/batch` */
  call: string;
  /** 200 saved, 202 accepted (being saved), 429 busy, 4xx refused. */
  status: number;
  items: number;
  /** How long Retwho took to answer, in milliseconds. */
  ms: number;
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
  /** The connector's pushes and sessions (admin only). */
  push?: PushStatus;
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

/** `POST /admin/retailer-pos/:shopId/retake`: what was removed of Retwho's own copy. */
export interface RetakeResult {
  filename: string;
  periodType: "Shift" | "Day";
  removed: Record<string, number>;
}

// ---- SyncDesk: how departments and products move between Retwho and the POS ----

/** auto: both ways by themselves. review: the retailer decides. off: nothing moves. */
export type SyncMode = "auto" | "review" | "off";

/** Where a store's mode comes from: its own choice, the one for all stores, or the default. */
export type SyncModeSource = "shop" | "global" | "default";

/** `GET /admin/retailer-pos/syncdesk`: the choice for ALL stores. */
export interface SyncDeskGlobal {
  /** The choice for all stores (null: none made yet). */
  mode: SyncMode | null;
  /** What a store with no choice of its own gets (review when none was made). */
  effectiveMode: SyncMode;
  changedAt: string | null;
  /** Stores that have their own choice and so do not follow this one. */
  storesWithOwnChoice: number;
  /** Only the Super Admin can change it. */
  canChange: boolean;
  /** After a save with resetStores: how many stores were handed back. */
  storesReset?: number;
}

/** `GET /admin/retailer-pos/:shopId/syncdesk`: one store. */
export interface SyncDeskShop {
  /** What applies to this store now. */
  mode: SyncMode;
  source: SyncModeSource;
  globalMode: SyncMode | null;
  /** This store's own choice (null: it follows all stores). */
  shopMode: SyncMode | null;
  changedAt: string | null;
  /** What the POS sent that waits for the retailer. */
  inbox: { open: number; failed: number };
  /** What Retwho made or changed that the POS has not got. */
  outbound: { open: number; pending: number; failed: number };
  canChange: boolean;
}
