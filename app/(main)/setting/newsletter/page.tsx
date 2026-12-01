"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Download, Mail } from "lucide-react";
import {
  useCurrentAccess,
  PermissionGuard,
} from "@/components/modules/access-control";
import { PERMISSIONS } from "@/components/modules/access-control/_config/permission";
import {
  SubscriberFormDialog,
  SubscriberListTable,
  SubscriberStats,
} from "@/components/modules/newsletter";
import type {
  Subscriber,
  SubscriberCreatePayload,
  SubscriberListQuery,
  SubscriberSource,
  SubscriberStatus,
} from "@/components/modules/newsletter";
import {
  useCreateSubscriberMutation,
  useDeleteSubscriberMutation,
  useGetSubscriberStatsQuery,
  useGetSubscribersQuery,
  useUpdateSubscriberMutation,
} from "@/featured/newsletter/newsletterApiSlice";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getApiErrorMessage } from "@/lib/apiError";
import { downloadAuthedFile } from "@/lib/download";
import { Button } from "@/components/ui/button/Button";
import { PlusIcon } from "@/components/icons/Icons";

export default function NewsletterPage() {
  const user = useCurrentAccess();

  // Query state — everything here goes to the API, nothing is filtered locally.
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [formOpen, setFormOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const debouncedSearch = useDebouncedValue(search);

  const resetTo =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const listQuery: SubscriberListQuery = {
    page,
    limit,
    ...(debouncedSearch.trim() ? { searchTerm: debouncedSearch.trim() } : {}),
    ...(statusFilter !== "all"
      ? { status: statusFilter as SubscriberStatus }
      : {}),
    ...(sourceFilter !== "all"
      ? { source: sourceFilter as SubscriberSource }
      : {}),
  };

  const {
    data: list,
    isLoading: isListLoading,
    isFetching: isListFetching,
  } = useGetSubscribersQuery(listQuery);

  const { data: stats, isLoading: isStatsLoading } =
    useGetSubscriberStatsQuery(undefined);

  const [createSubscriber, { isLoading: isCreating }] =
    useCreateSubscriberMutation();
  const [updateSubscriber] = useUpdateSubscriberMutation();
  const [deleteSubscriber, { isLoading: isDeleting }] =
    useDeleteSubscriberMutation();

  const subscribers = list?.subscribers ?? [];
  const total = list?.meta?.total ?? 0;

  const handleCreate = async (payload: SubscriberCreatePayload) => {
    await createSubscriber(payload).unwrap();
    toast.success(`${payload.email} added to the list`);
  };

  const handleStatusChange = async (
    subscriber: Subscriber,
    status: SubscriberStatus,
  ) => {
    try {
      await updateSubscriber({ id: subscriber._id, data: { status } }).unwrap();
      toast.success(
        status === "subscribed"
          ? `${subscriber.email} subscribed again`
          : `${subscriber.email} unsubscribed`,
      );
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Could not update the subscriber."),
      );
    }
  };

  const handleDelete = async (subscriber: Subscriber) => {
    try {
      await deleteSubscriber(subscriber._id).unwrap();
      toast.success(`${subscriber.email} deleted`);
      if (subscribers.length === 1 && page > 1) setPage(page - 1);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Could not delete the subscriber."),
      );
    }
  };

  // Exports what the status filter shows — every page, not just this one.
  const handleExport = async () => {
    setExporting(true);
    try {
      const status = statusFilter !== "all" ? `?status=${statusFilter}` : "";
      await downloadAuthedFile(
        `/newsletter/export${status}`,
        `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`,
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not export the list."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <PermissionGuard
      user={user}
      permissions={[PERMISSIONS.WEB_SUBSCRIBER_LIST]}
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-destructive/10">
            <Mail className="w-8 h-8 text-destructive" />
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold text-foreground">
              Access Denied
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              You do not have permission to view subscribers.
            </p>
          </div>
        </div>
      }
    >
      <div className="min-h-[calc(100dvh-93px)] sm:min-h-[calc(100dvh-109px)] p-3 sm:p-5 rounded-lg border border-border bg-card text-card-foreground">
        {/* Page header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
          <div>
            <h1 className="sm:text-2xl text-xl font-medium">Newsletter</h1>
            <p className="text-sm text-muted-foreground">
              People who subscribed to the newsletter on the website.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleExport}
              loading={exporting}
              className="px-3.5"
            >
              <Download className="size-4" />
              Export CSV
            </Button>
            <Button onClick={() => setFormOpen(true)} className="px-3.5">
              <PlusIcon className="size-4.5" />
              Add Subscriber
            </Button>
          </div>
        </div>

        {/* Stats */}
        <SubscriberStats stats={stats} loading={isStatsLoading} />

        {/* Table */}
        <div className="rounded-xl border border-border bg-card p-3 sm:p-5">
          <SubscriberListTable
            subscribers={subscribers}
            total={total}
            loading={isListLoading || isListFetching}
            search={search}
            onSearchChange={resetTo(setSearch)}
            statusFilter={statusFilter}
            onStatusFilterChange={resetTo(setStatusFilter)}
            sourceFilter={sourceFilter}
            onSourceFilterChange={resetTo(setSourceFilter)}
            page={page}
            onPageChange={setPage}
            limit={limit}
            onLimitChange={resetTo(setLimit)}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
            deleting={isDeleting}
          />
        </div>

        <SubscriberFormDialog
          open={formOpen}
          onClose={() => setFormOpen(false)}
          onCreate={handleCreate}
          saving={isCreating}
        />
      </div>
    </PermissionGuard>
  );
}
