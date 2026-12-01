"use client";

import { useState } from "react";
import { Input } from "@/components/ui";
import { Table, Column } from "@/components/ui/table/Table";
import { SimpleTooltip } from "@/components/ui/tooltip/Tooltip";
import { Mail, MailCheck, MailX, Trash2 } from "lucide-react";
import { SearchIcon } from "@/components/icons/Icons";
import DeleteModal from "@/components/ui/modal/DeleteModal";
import {
  Select,
  SelectContent,
  SelectItems,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select/Select";

import {
  formatDate,
  SUBSCRIBER_SOURCE_FILTER_OPTIONS,
  SUBSCRIBER_SOURCE_LABELS,
  SUBSCRIBER_STATUS_FILTER_OPTIONS,
  SUBSCRIBER_STATUS_LABELS,
  subscriberStatusStyle,
} from "../_data/newsletter-options";
import type { Subscriber, SubscriberStatus } from "../_types/newsletter.types";

interface SubscriberListTableProps {
  subscribers: Subscriber[];
  total: number;
  loading?: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  sourceFilter: string;
  onSourceFilterChange: (value: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  limit: number;
  onLimitChange: (limit: number) => void;
  onStatusChange?: (subscriber: Subscriber, status: SubscriberStatus) => void;
  onDelete?: (subscriber: Subscriber) => Promise<void> | void;
  deleting?: boolean;
  canManage?: boolean;
}

const ACTION_BUTTON =
  "cursor-pointer center size-8 rounded-lg border border-border bg-card text-muted-foreground transition-all duration-150";

export default function SubscriberListTable({
  subscribers,
  total,
  loading,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sourceFilter,
  onSourceFilterChange,
  page,
  onPageChange,
  limit,
  onLimitChange,
  onStatusChange,
  onDelete,
  deleting,
  canManage = true,
}: SubscriberListTableProps) {
  const [toDelete, setToDelete] = useState<Subscriber | null>(null);

  const columns: Column<Subscriber>[] = [
    {
      id: "email",
      header: "Subscriber",
      cell: (value, row) => (
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 shrink-0">
            <Mail className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {row.email}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {row.name || "—"}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "source",
      header: "Source",
      className: "hidden sm:table-cell",
      cell: (value, row) => (
        <div>
          <p className="text-sm text-foreground">
            {SUBSCRIBER_SOURCE_LABELS[row.source] ?? row.source}
          </p>
          {row.addedBy?.name && (
            <p className="text-xs text-muted-foreground">
              by {row.addedBy.name}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      className: "text-center",
      cell: (value, row) => (
        <span
          className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded ${subscriberStatusStyle(
            row.status,
          )}`}
        >
          {SUBSCRIBER_STATUS_LABELS[row.status] ?? row.status}
        </span>
      ),
    },
    {
      id: "subscribedAt",
      header: "Subscribed",
      className: "hidden md:table-cell",
      cell: (value, row) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(row.subscribedAt)}
        </span>
      ),
    },
    {
      id: "unsubscribedAt",
      header: "Left",
      className: "hidden lg:table-cell",
      cell: (value, row) => (
        <span className="text-sm text-muted-foreground">
          {row.status === "unsubscribed" ? formatDate(row.unsubscribedAt) : "—"}
        </span>
      ),
    },
    ...(canManage
      ? [
          {
            id: "actions" as keyof Subscriber,
            header: "Actions",
            className: "justify-end text-right",
            cell: (value: unknown, row: Subscriber) => (
              <div className="flex items-center justify-end gap-1">
                <SimpleTooltip
                  content={
                    row.status === "subscribed" ? "Unsubscribe" : "Resubscribe"
                  }
                  position="top"
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onStatusChange?.(
                        row,
                        row.status === "subscribed"
                          ? "unsubscribed"
                          : "subscribed",
                      );
                    }}
                    className={`${ACTION_BUTTON} hover:border-primary/50 hover:text-primary`}
                  >
                    {row.status === "subscribed" ? (
                      <MailX className="w-3.5 h-3.5" />
                    ) : (
                      <MailCheck className="w-3.5 h-3.5" />
                    )}
                  </button>
                </SimpleTooltip>

                <SimpleTooltip content="Delete permanently" position="top">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setToDelete(row);
                    }}
                    className={`${ACTION_BUTTON} hover:border-destructive/50 hover:text-destructive`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </SimpleTooltip>
              </div>
            ),
          } as Column<Subscriber>,
        ]
      : []),
  ];

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
        <h3 className="text-xl font-medium text-foreground">Subscribers</h3>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <Input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search email or name..."
              startIcon={
                <SearchIcon className="w-4 h-4 text-muted-foreground" />
              }
              className="h-10 w-full bg-card border-border"
            />
          </div>

          <div className="flex gap-2 w-full sm:w-auto justify-end">
            <div className="relative w-36">
              <Select value={sourceFilter} onValueChange={onSourceFilterChange}>
                <SelectTrigger className="h-10 rounded-md bg-card text-foreground">
                  <SelectValue
                    options={SUBSCRIBER_SOURCE_FILTER_OPTIONS}
                    placeholder="All Sources"
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItems options={SUBSCRIBER_SOURCE_FILTER_OPTIONS} />
                </SelectContent>
              </Select>
            </div>

            <div className="relative w-36">
              <Select value={statusFilter} onValueChange={onStatusFilterChange}>
                <SelectTrigger className="h-10 rounded-md bg-card text-foreground">
                  <SelectValue
                    options={SUBSCRIBER_STATUS_FILTER_OPTIONS}
                    placeholder="All Status"
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItems options={SUBSCRIBER_STATUS_FILTER_OPTIONS} />
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <Table<Subscriber>
        data={subscribers}
        columns={columns}
        loading={loading}
        pagination
        page={page}
        setPage={onPageChange}
        limit={limit}
        setLimit={onLimitChange}
        totalData={total}
        bordered
        emptyMessage="No subscribers found"
        emptyDescription="Addresses entered in the website's subscribe box show up here."
        headerColor="bg-muted/60"
        tableClassName="min-w-full"
      />

      <DeleteModal
        title="Delete Permanently?"
        text={`Remove ${toDelete?.email} from the list entirely? Use this for "forget my address" requests — to just stop emails, unsubscribe instead.`}
        deleteModal={!!toDelete}
        setDeleteModal={(open) => {
          if (!open) setToDelete(null);
        }}
        selectedRow={toDelete}
        isLoading={deleting}
        handleDelete={async (row) => {
          if (!row) return;
          await onDelete?.(row);
          setToDelete(null);
        }}
      />
    </div>
  );
}
