"use client";

import { Inbox, MailOpen, MailCheck, Archive } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton/Skeleton";

import type { ContactStats as ContactStatsData } from "../_types/contact.types";

interface ContactStatsProps {
  /** `GET /contacts/stats` — counts every message, not just this page. */
  stats?: ContactStatsData;
  loading?: boolean;
}

const EMPTY_STATS: ContactStatsData = {
  totalContacts: 0,
  newContacts: 0,
  readContacts: 0,
  repliedContacts: 0,
  archivedContacts: 0,
  receivedThisMonth: 0,
  receivedToday: 0,
  notificationFailed: 0,
};

export default function ContactStats({ stats, loading }: ContactStatsProps) {
  const {
    totalContacts,
    newContacts,
    readContacts,
    repliedContacts,
    archivedContacts,
    receivedThisMonth,
    receivedToday,
    notificationFailed,
  } = stats ?? EMPTY_STATS;

  // Everything that came in and is not archived — the share of it answered.
  const open = totalContacts - archivedContacts;
  const replyRate = open > 0 ? Math.round((repliedContacts / open) * 100) : 0;

  const cards = [
    {
      label: "Total Messages",
      value: totalContacts,
      icon: Inbox,
      color: "text-primary",
      bg: "bg-primary/10",
      trend: `${receivedThisMonth} this month · ${receivedToday} today`,
    },
    {
      // The work queue: nobody has looked at these yet.
      label: "New",
      value: newContacts,
      icon: MailOpen,
      color: newContacts > 0 ? "text-warning" : "text-muted-foreground",
      bg: newContacts > 0 ? "bg-warning/10" : "bg-muted",
      trend: `${readContacts} read, awaiting a reply`,
    },
    {
      label: "Replied",
      value: repliedContacts,
      icon: MailCheck,
      color: "text-success",
      bg: "bg-success/10",
      trend: `${replyRate}% of open messages answered`,
    },
    {
      label: "Archived",
      value: archivedContacts,
      icon: Archive,
      color: "text-muted-foreground",
      bg: "bg-muted",
      // A failed team-inbox email means someone may only ever see the message
      // here — worth surfacing.
      trend:
        notificationFailed > 0
          ? `${notificationFailed} inbox email${notificationFailed === 1 ? "" : "s"} failed`
          : "All inbox emails delivered",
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
