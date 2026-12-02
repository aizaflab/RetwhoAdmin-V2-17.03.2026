import { apiSlice } from "../api/apiSlice";

import type {
  Store,
  StoreAdminStatusPayload,
  StoreListMeta,
  StoreListQuery,
  StoreListResult,
  StoreStatsData,
  StoreType,
  StoreUpdatePayload,
} from "@/components/modules/store";

// Wholesaler and retailer stores, at `/shop` (admin routes). Every response is
// wrapped in the standard envelope, so each endpoint unwraps it.

const EMPTY_META: StoreListMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPage: 1,
};

interface Envelope<T> {
  status?: boolean;
  statusCode?: number;
  message?: string;
  meta?: StoreListMeta;
  data?: T;
}

function buildQueryString(params: Record<string, unknown> = {}): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : "";
}

const storeApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // GET : paginated list of one kind of store. Search, filters and paging
    // are all server-side.
    getStores: builder.query({
      query: (params: StoreListQuery) => ({
        url: `/shop${buildQueryString({ ...params })}`,
      }),
      transformResponse: (response: Envelope<Store[]>): StoreListResult => ({
        stores: response?.data ?? [],
        meta: response?.meta ?? EMPTY_META,
      }),
      providesTags: ["stores"],
    }),

    getStoreStats: builder.query({
      query: (businessType: StoreType) => ({
        url: `/shop/stats?businessType=${businessType}`,
      }),
      transformResponse: (response: Envelope<StoreStatsData>) => response?.data,
      providesTags: ["stores"],
    }),

    // GET : one store in full — licences, owner, who last changed its status.
    getStore: builder.query({
      query: (id: string) => ({ url: `/shop/${id}` }),
      transformResponse: (response: Envelope<Store>) => response?.data,
      providesTags: (result, error, id) => [{ type: "store" as const, id }],
    }),

    // Store options for selects (e.g. the Seller Products store filter).
    // `all` includes inactive and suspended stores.
    getStoreOptions: builder.query({
      query: (
        params: { businessType?: StoreType | "all"; all?: boolean } = {},
      ) => ({
        url: `/shop/options${buildQueryString({
          businessType: params.businessType ?? "all",
          all: params.all ? "true" : undefined,
        })}`,
      }),
      transformResponse: (
        response: Envelope<
          { label: string; value: string; businessType: StoreType }[]
        >,
      ) => response?.data ?? [],
      providesTags: ["stores"],
    }),

    // PATCH : store details (and its own status).
    updateStore: builder.mutation({
      query: ({ id, data }: { id: string; data: StoreUpdatePayload }) => ({
        url: `/shop/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        "stores",
        { type: "store" as const, id },
      ],
    }),

    // PATCH : Retwho's switch — suspend (with a reason) or re-activate.
    updateStoreAdminStatus: builder.mutation({
      query: ({ id, data }: { id: string; data: StoreAdminStatusPayload }) => ({
        url: `/shop/${id}/admin-status`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        "stores",
        { type: "store" as const, id },
      ],
    }),

    // DELETE : soft delete.
    deleteStore: builder.mutation({
      query: (id: string) => ({ url: `/shop/${id}`, method: "DELETE" }),
      invalidatesTags: ["stores"],
    }),
  }),
});

export const {
  useGetStoresQuery,
  useGetStoreStatsQuery,
  useGetStoreQuery,
  useGetStoreOptionsQuery,
  useUpdateStoreMutation,
  useUpdateStoreAdminStatusMutation,
  useDeleteStoreMutation,
} = storeApiSlice;
