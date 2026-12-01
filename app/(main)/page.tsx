"use client";

import { useState } from "react";
import {
  DashboardActivity,
  DashboardStats,
  OrderStatusBreakdown,
  TrendChart,
  toDayString,
} from "@/components/modules/dashboard";
import { HugeCalender } from "@/components/ui/calendar/HugeCalender";
import {
  useGetDashboardActivityQuery,
  useGetDashboardOverviewQuery,
  useGetDashboardTrendsQuery,
} from "@/featured/dashboard/dashboardApiSlice";
import { getApiErrorMessage } from "@/lib/apiError";

const DEFAULT_DAYS = 30;

const defaultRange = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (DEFAULT_DAYS - 1));
  return { start, end };
};

export default function DashboardPage() {
  const [inputRange, setInputRange] = useState<{
    start: Date | null;
    end: Date | null;
  }>(defaultRange);

  // The picker reports a half-picked range while a second day is chosen; the
  // queries keep the last complete one until then.
  const [range, setRange] = useState(() => {
    const { start, end } = defaultRange();
    return { from: toDayString(start), to: toDayString(end) };
  });

  const handleRangeChange = (next: {
    start: Date | null;
    end: Date | null;
  }) => {
    setInputRange(next);
    if (next.start && next.end) {
      const [a, b] =
        next.start <= next.end
          ? [next.start, next.end]
          : [next.end, next.start];
      setRange({ from: toDayString(a), to: toDayString(b) });
    }
  };

  const overview = useGetDashboardOverviewQuery(range);
  const activity = useGetDashboardActivityQuery(range);
  const trends = useGetDashboardTrendsQuery(12);

  const error = overview.error ?? activity.error ?? trends.error;

  return (
    <div className="min-h-[calc(100dvh-93px)] rounded-lg border border-border bg-card p-3 text-card-foreground sm:min-h-[calc(100dvh-109px)] sm:p-5">
      <div className="mx-auto space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-medium sm:text-2xl">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              How Retwho is doing — orders, commission, stores and what needs
              attention.
            </p>
          </div>
          <HugeCalender
            value={inputRange}
            onChange={handleRangeChange}
            variant="professional"
            dateDesignStyle="box"
            dateShape="rounded-md"
            inputClass="w-[230px]"
            placeholder="Select Date Range"
            align="right"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {getApiErrorMessage(
              error,
              "Some dashboard data could not be loaded.",
            )}
          </p>
        )}

        <DashboardStats
          data={overview.data}
          loading={overview.isLoading || overview.isFetching}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <TrendChart data={trends.data} loading={trends.isLoading} />
          <OrderStatusBreakdown
            data={overview.data}
            loading={overview.isLoading || overview.isFetching}
          />
        </div>

        <DashboardActivity data={activity.data} loading={activity.isLoading} />
      </div>
    </div>
  );
}
