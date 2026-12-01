"use client";

import { Mail, MailCheck, MailX, TrendingUp } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton/Skeleton";

import { SUBSCRIBER_SOURCE_LABELS } from "../_data/newsletter-options";
import type { SubscriberStats as SubscriberStatsData } from "../_types/newsletter.types";

interface SubscriberStatsProps {
  /** `GET /newsletter/stats` — counts every subscriber, not just this page. */
  stats?: SubscriberStatsData;
  loading?: boolean;
}

const EMPTY_STATS: SubscriberStatsData = {
  totalSubscribers: 0,
  activeSubscribers: 0,
  unsubscribed: 0,
  newThisMonth: 0,
  unsubscribedThisMonth: 0,
  bySource: [],
};

export default function SubscriberStats({
  stats,
  loading,
}: SubscriberStatsProps) {
  const {
    totalSubscribers,
    activeSubscribers,
    unsubscribed,
    newThisMonth,
    unsubscribedThisMonth,
    bySource,
  } = stats ?? EMPTY_STATS;

  const topSource = bySource[0];
  const netThisMonth = newThisMonth - unsubscribedThisMonth;
  const churnRate =
    totalSubscribers > 0
      ? Math.round((unsubscribed / totalSubscribers) * 100)
      : 0;

  const cards = [
    {
      label: "Total Addresses",
      value: totalSubscribers,
      icon: Mail,
      color: "text-primary",
      bg: "bg-primary/10",
      trend: topSource
        ? `Most from ${SUBSCRIBER_SOURCE_LABELS[topSource.source] ?? topSource.source}`
        : "No sign-ups yet",
    },
    {
      // The number that matters: who will actually receive the next send.
      label: "Subscribed",
      value: activeSubscribers,
      icon: MailCheck,
      color: "text-success",
      bg: "bg-success/10",
      trend: `${churnRate}% of all addresses left`,
    },
    {
      label: "New This Month",
      value: newThisMonth,
      icon: TrendingUp,
      color: netThisMonth >= 0 ? "text-success" : "text-warning",
      bg: netThisMonth >= 0 ? "bg-success/10" : "bg-warning/10",
      trend: `${netThisMonth >= 0 ? "+" : ""}${netThisMonth} net after unsubscribes`,
    },
    {
      label: "Unsubscribed",
      value: unsubscribed,
      icon: MailX,
      color: "text-muted-foreground",
      bg: "bg-muted",
      trend: `${unsubscribedThisMonth} this month`,
    },
  ];

  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="relative rounded-xl border border-border bg-card p-3 sm:p-5"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {card.label}
              </p>
              {loading ? (
                <Skeleton className="mt-2 h-7 w-12" />
              ) : (
                <h3 className="poppins mt-1.5 text-2xl font-semibold tabular-nums text-foreground">
                  {card.value}
                </h3>
              )}
            </div>
            <div className={`rounded-lg p-2.5 ${card.bg}`}>
              <card.icon className={`size-4 ${card.color}`} />
            </div>
          </div>
          <p className="mt-3 text-xs font-medium text-muted-foreground">
            {card.trend}
          </p>
        </div>
      ))}
    </div>
  );
}
