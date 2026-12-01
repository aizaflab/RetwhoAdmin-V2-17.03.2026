import { apiSlice } from "../api/apiSlice";

import type {
  DashboardActivityData,
  DashboardOverview,
  DashboardRangeQuery,
  DashboardTrendPoint,
} from "@/components/modules/dashboard";

// The admin dashboard, at `/admin/dashboard`. Three separate reads so each
// section loads (and re-loads on a date change) on its own.

interface Envelope<T> {
  status?: boolean;
  message?: string;
  data?: T;
}

const dashboardApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // KPI cards for the selected period.
    getDashboardOverview: builder.query({
      query: ({ from, to }: DashboardRangeQuery) => ({
        url: `/admin/dashboard/overview?from=${from}&to=${to}`,
      }),
      transformResponse: (response: Envelope<DashboardOverview>) =>
        response?.data,
      providesTags: ["dashboard"],
    }),

    // Monthly series for the trend chart — not tied to the date picker.
    getDashboardTrends: builder.query({
      query: (months: number = 12) => ({
        url: `/admin/dashboard/trends?months=${months}`,
      }),
      transformResponse: (response: Envelope<DashboardTrendPoint[]>) =>
        response?.data ?? [],
      providesTags: ["dashboard"],
    }),

    // Recent orders, top wholesalers in the period, and the activity feed.
    getDashboardActivity: builder.query({
      query: ({ from, to }: DashboardRangeQuery) => ({
        url: `/admin/dashboard/activity?from=${from}&to=${to}`,
      }),
      transformResponse: (response: Envelope<DashboardActivityData>) =>
        response?.data,
      providesTags: ["dashboard"],
    }),
  }),
});

export const {
  useGetDashboardOverviewQuery,
  useGetDashboardTrendsQuery,
  useGetDashboardActivityQuery,
} = dashboardApiSlice;
