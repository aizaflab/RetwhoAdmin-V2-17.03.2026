import { apiSlice } from "../api/apiSlice";

import type {
  CatalogRun,
  GlobalPosWritePolicy,
  PosConnection,
  ReportImport,
  ReportWindow,
  RetailerPosOverview,
  RetailerPosOverviewQuery,
  PosWritePolicy,
  RetakeResult,
  StoredPos,
  SyncDeskGlobal,
  SyncDeskShop,
  SyncMode,
} from "@/components/modules/retailer-pos";

// A retailer's POS, run by the super admin, at `/admin/retailer-pos/:shopId`.
// The same connect the retailer has: the license key is tried against the POS
// first, saved encrypted, and never sent back (only its last four characters).
// After a connect the server reads the departments, then the products, then the
// reports for the chosen history. The POS is only ever read.

const BASE = "/admin/retailer-pos";

interface Envelope<T> {
  status?: boolean;
  statusCode?: number;
  message?: string;
  data?: T;
}

const data = <T>(response: Envelope<T>) => response.data as T;

const retailerPosApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // GET : every retailer and where its POS stands (summary + one page).
    getRetailerPosOverview: builder.query<
      RetailerPosOverview,
      RetailerPosOverviewQuery
    >({
      query: ({ page, limit, searchTerm, status }) => {
        const search = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          status,
        });

        if (searchTerm) search.set("searchTerm", searchTerm);

        return `${BASE}?${search}`;
      },
      transformResponse: data<RetailerPosOverview>,
      providesTags: [{ type: "retailerPos", id: "OVERVIEW" }],
    }),

    getRetailerPos: builder.query<PosConnection, string>({
      query: (shopId) => `${BASE}/${shopId}`,
      transformResponse: data<PosConnection>,
      providesTags: (_r, _e, shopId) => [{ type: "retailerPos", id: shopId }],
    }),

    // POST : connect. Refused (422) when the POS does not accept the key.
    connectRetailerPos: builder.mutation<
      PosConnection,
      {
        shopId: string;
        licenseKey: string;
        name?: string;
        reportWindow: ReportWindow;
      }
    >({
      query: ({ shopId, ...body }) => ({
        url: `${BASE}/${shopId}`,
        method: "POST",
        body,
      }),
      transformResponse: data<PosConnection>,
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: "retailerPos", id: shopId },
        { type: "retailerPos", id: "OVERVIEW" },
        { type: "retailerPosRuns", id: shopId },
        { type: "retailerPosReports", id: shopId },
        { type: "retailerPosStored", id: shopId },
      ],
    }),

    checkRetailerPos: builder.mutation<PosConnection, string>({
      query: (shopId) => ({ url: `${BASE}/${shopId}/check`, method: "POST" }),
      transformResponse: data<PosConnection>,
      invalidatesTags: (_r, _e, shopId) => [
        { type: "retailerPos", id: shopId },
      ],
    }),

    // DELETE : disconnect. The POS is closed and set aside, never erased.
    disconnectRetailerPos: builder.mutation<PosConnection, string>({
      query: (shopId) => ({ url: `${BASE}/${shopId}`, method: "DELETE" }),
      transformResponse: data<PosConnection>,
      invalidatesTags: (_r, _e, shopId) => [
        { type: "retailerPos", id: shopId },
        { type: "retailerPos", id: "OVERVIEW" },
        { type: "retailerPosStored", id: shopId },
      ],
    }),

    // The reads of the departments and products, newest first.
    getRetailerPosRuns: builder.query<CatalogRun[], string>({
      query: (shopId) => `${BASE}/${shopId}/catalog/runs?limit=5`,
      transformResponse: (response: Envelope<CatalogRun[]>) =>
        response.data ?? [],
      providesTags: (_r, _e, shopId) => [
        { type: "retailerPosRuns", id: shopId },
      ],
    }),

    // POST : read the departments, then the products, again (new ones only).
    startRetailerPosImport: builder.mutation<CatalogRun, string>({
      query: (shopId) => ({
        url: `${BASE}/${shopId}/catalog/import`,
        method: "POST",
        body: {
          confirm: true,
          types: ["department", "product"],
          mode: "new-only",
        },
      }),
      transformResponse: data<CatalogRun>,
      invalidatesTags: (_r, _e, shopId) => [
        { type: "retailerPosRuns", id: shopId },
      ],
    }),

    getRetailerPosReports: builder.query<ReportImport, string>({
      query: (shopId) => `${BASE}/${shopId}/reports`,
      transformResponse: data<ReportImport>,
      providesTags: (_r, _e, shopId) => [
        { type: "retailerPosReports", id: shopId },
      ],
    }),

    // POST : read the reports (again), optionally for another history.
    startRetailerPosReports: builder.mutation<
      ReportImport,
      { shopId: string; reportWindow?: ReportWindow }
    >({
      query: ({ shopId, reportWindow }) => ({
        url: `${BASE}/${shopId}/reports`,
        method: "POST",
        body: reportWindow ? { reportWindow } : {},
      }),
      transformResponse: data<ReportImport>,
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: "retailerPosReports", id: shopId },
        { type: "retailerPosStored", id: shopId },
      ],
    }),

    // What is saved in Retwho so far.
    getRetailerPosStored: builder.query<StoredPos, string>({
      query: (shopId) => `${BASE}/${shopId}/stored`,
      transformResponse: data<StoredPos>,
      providesTags: (_r, _e, shopId) => [
        { type: "retailerPosStored", id: shopId },
      ],
    }),

    // Forgets Retwho's OWN copy of one closed Shift or Day so the connector
    // sends it again. Nothing is changed at the store's POS.
    retakeRetailerPosDay: builder.mutation<
      RetakeResult,
      { shopId: string; filename: string; periodType?: "Shift" | "Day" }
    >({
      query: ({ shopId, ...body }) => ({
        url: `${BASE}/${shopId}/retake`,
        method: "POST",
        body: { ...body, confirm: true },
      }),
      transformResponse: data<RetakeResult>,
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: "retailerPosStored", id: shopId },
      ],
    }),

    // What Retwho may do at this store's POS (delete / update). Blocked by default.
    getRetailerPosWritePolicy: builder.query<PosWritePolicy, string>({
      query: (shopId) => `${BASE}/${shopId}/write-policy`,
      transformResponse: data<PosWritePolicy>,
      providesTags: (_r, _e, shopId) => [
        { type: "retailerPosWritePolicy", id: shopId },
      ],
    }),

    // The same two switches for ALL stores. Off until the Super Admin turns them on.
    getRetailerPosGlobalPolicy: builder.query<GlobalPosWritePolicy, void>({
      query: () => `${BASE}/write-policy`,
      transformResponse: data<GlobalPosWritePolicy>,
      providesTags: ["retailerPosWritePolicy"],
    }),

    setRetailerPosGlobalPolicy: builder.mutation<
      GlobalPosWritePolicy,
      { allowDelete?: boolean; allowUpdate?: boolean }
    >({
      query: (body) => ({
        url: `${BASE}/write-policy`,
        method: "PUT",
        body,
      }),
      transformResponse: data<GlobalPosWritePolicy>,
      // Every store's policy view includes the all-stores switches
      invalidatesTags: ["retailerPosWritePolicy"],
    }),

    // Super Admin only. Blocking is always accepted; allowing is refused while
    // the server lock is on.
    setRetailerPosWritePolicy: builder.mutation<
      PosWritePolicy,
      { shopId: string; allowDelete?: boolean; allowUpdate?: boolean }
    >({
      query: ({ shopId, ...body }) => ({
        url: `${BASE}/${shopId}/write-policy`,
        method: "PUT",
        body,
      }),
      transformResponse: data<PosWritePolicy>,
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: "retailerPosWritePolicy", id: shopId },
      ],
    }),

    // SyncDesk: how departments and products move between Retwho and the POS
    // (auto / review / off). One choice for ALL stores, and one per store that
    // overrides it. Anyone may look; only the Super Admin changes.
    getSyncDeskGlobal: builder.query<SyncDeskGlobal, void>({
      query: () => `${BASE}/syncdesk`,
      transformResponse: data<SyncDeskGlobal>,
      providesTags: ["retailerPosSyncDesk"],
    }),

    // resetStores: true also hands every store back to this choice.
    setSyncDeskGlobal: builder.mutation<
      SyncDeskGlobal,
      { mode: SyncMode; resetStores?: boolean }
    >({
      query: (body) => ({ url: `${BASE}/syncdesk`, method: "PUT", body }),
      transformResponse: data<SyncDeskGlobal>,
      invalidatesTags: [
        "retailerPosSyncDesk",
        { type: "retailerPos", id: "OVERVIEW" },
      ],
    }),

    getSyncDeskShop: builder.query<SyncDeskShop, string>({
      query: (shopId) => `${BASE}/${shopId}/syncdesk`,
      transformResponse: data<SyncDeskShop>,
      providesTags: (_r, _e, shopId) => [
        { type: "retailerPosSyncDesk", id: shopId },
        "retailerPosSyncDesk",
      ],
    }),

    // mode: null = this store follows the choice for all stores again.
    setSyncDeskShop: builder.mutation<
      SyncDeskShop,
      { shopId: string; mode: SyncMode | null }
    >({
      query: ({ shopId, mode }) => ({
        url: `${BASE}/${shopId}/syncdesk`,
        method: "PUT",
        body: { mode },
      }),
      transformResponse: data<SyncDeskShop>,
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: "retailerPosSyncDesk", id: shopId },
        "retailerPosSyncDesk",
        { type: "retailerPos", id: "OVERVIEW" },
      ],
    }),
  }),
});

export const {
  useGetRetailerPosOverviewQuery,
  useGetRetailerPosQuery,
  useConnectRetailerPosMutation,
  useCheckRetailerPosMutation,
  useDisconnectRetailerPosMutation,
  useGetRetailerPosRunsQuery,
  useStartRetailerPosImportMutation,
  useGetRetailerPosReportsQuery,
  useStartRetailerPosReportsMutation,
  useGetRetailerPosStoredQuery,
  useRetakeRetailerPosDayMutation,
  useGetRetailerPosWritePolicyQuery,
  useGetRetailerPosGlobalPolicyQuery,
  useSetRetailerPosGlobalPolicyMutation,
  useSetRetailerPosWritePolicyMutation,
  useGetSyncDeskGlobalQuery,
  useSetSyncDeskGlobalMutation,
  useGetSyncDeskShopQuery,
  useSetSyncDeskShopMutation,
} = retailerPosApiSlice;
