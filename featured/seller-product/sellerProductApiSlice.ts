import { apiSlice } from "../api/apiSlice";

import type {
  SellerProduct,
  SellerProductListMeta,
  SellerProductListResult,
  SellerProductQuery,
  SellerProductStatsData,
} from "@/components/modules/seller-product";

// Every store's products, read-only, at `/admin/seller-products`.

const EMPTY_META: SellerProductListMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPage: 1,
};

interface Envelope<T> {
  status?: boolean;
  message?: string;
  meta?: SellerProductListMeta;
  data?: T;
}

function buildQueryString(params: SellerProductQuery = {}): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : "";
}

const sellerProductApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSellerProducts: builder.query({
      query: (params: SellerProductQuery = {}) => ({
        url: `/admin/seller-products${buildQueryString(params)}`,
      }),
      transformResponse: (
        response: Envelope<SellerProduct[]>,
      ): SellerProductListResult => ({
        products: response?.data ?? [],
        meta: response?.meta ?? EMPTY_META,
      }),
      providesTags: ["seller-products"],
    }),

    getSellerProductStats: builder.query({
      query: () => ({ url: "/admin/seller-products/stats" }),
      transformResponse: (response: Envelope<SellerProductStatsData>) =>
        response?.data,
      providesTags: ["seller-products"],
    }),
  }),
});

export const { useGetSellerProductsQuery, useGetSellerProductStatsQuery } =
  sellerProductApiSlice;
