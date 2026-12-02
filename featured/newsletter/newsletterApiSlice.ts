import { apiSlice } from "../api/apiSlice";

import type {
  Subscriber,
  SubscriberCreatePayload,
  SubscriberListMeta,
  SubscriberListQuery,
  SubscriberListResult,
  SubscriberStatsData,
  SubscriberUpdatePayload,
} from "@/components/modules/newsletter";

// Newsletter subscribers, at `/newsletter`. The website's subscribe box and
// the unsubscribe link use the public endpoints; everything here is the admin
// side. CSV export is a file download — see `lib/download.ts`.

const EMPTY_META: SubscriberListMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPage: 1,
};

interface Envelope<T> {
  status?: boolean;
  statusCode?: number;
  message?: string;
  meta?: SubscriberListMeta;
  data?: T;
}

/** Drops empty values so the URL never carries `?searchTerm=&status=`. */
function buildQueryString(params: SubscriberListQuery = {}): string {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.set(key, String(value));
  });

  const query = search.toString();
  return query ? `?${query}` : "";
}

const newsletterApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSubscribers: builder.query({
      query: (params: SubscriberListQuery = {}) => ({
        url: `/newsletter${buildQueryString(params)}`,
      }),
      transformResponse: (
        response: Envelope<Subscriber[]>,
      ): SubscriberListResult => ({
        subscribers: response?.data ?? [],
        meta: response?.meta ?? EMPTY_META,
      }),
      providesTags: ["newsletter"],
    }),

    getSubscriberStats: builder.query({
      query: () => ({ url: "/newsletter/stats" }),
      transformResponse: (response: Envelope<SubscriberStatsData>) =>
        response?.data,
      providesTags: ["newsletter"],
    }),

    // POST : add an address by hand. 409 when it is already subscribed.
    createSubscriber: builder.mutation({
      query: (data: SubscriberCreatePayload) => ({
        url: "/newsletter",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["newsletter"],
    }),

    // PATCH : resubscribe / unsubscribe, or fix the name.
    updateSubscriber: builder.mutation({
      query: ({ id, data }: { id: string; data: SubscriberUpdatePayload }) => ({
        url: `/newsletter/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["newsletter"],
    }),

    // DELETE : permanent — how a "forget my address" request is honoured.
    deleteSubscriber: builder.mutation({
      query: (id: string) => ({ url: `/newsletter/${id}`, method: "DELETE" }),
      invalidatesTags: ["newsletter"],
    }),
  }),
});

export const {
  useGetSubscribersQuery,
  useGetSubscriberStatsQuery,
  useCreateSubscriberMutation,
  useUpdateSubscriberMutation,
  useDeleteSubscriberMutation,
} = newsletterApiSlice;
