"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Inbox } from "lucide-react";
import {
  useCurrentAccess,
  PermissionGuard,
} from "@/components/modules/access-control";
import { PERMISSIONS } from "@/components/modules/access-control/_config/permission";
import {
  ContactListTable,
  ContactStats,
  ContactViewDrawer,
  CONTACT_STATUS_LABELS,
} from "@/components/modules/contact";
import type {
  Contact,
  ContactListQuery,
  ContactStatus,
} from "@/components/modules/contact";
import {
  useDeleteContactMutation,
  useGetContactStatsQuery,
  useGetContactsQuery,
  useUpdateContactMutation,
} from "@/featured/contact/contactApiSlice";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getApiErrorMessage } from "@/lib/apiError";

function ContactMessages() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Query state — everything here goes to the API, nothing is filtered locally.
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // `?id=` is what the "new message" email links to, so the message opens
  // straight away.
  const [openId, setOpenId] = useState<string | null>(searchParams.get("id"));

  const debouncedSearch = useDebouncedValue(search);

  // Any change to what is being listed sends the table back to page 1.
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleLimitChange = (value: number) => {
    setLimit(value);
    setPage(1);
  };

  const listQuery: ContactListQuery = {
    page,
    limit,
    ...(debouncedSearch.trim() ? { searchTerm: debouncedSearch.trim() } : {}),
    ...(statusFilter !== "all"
      ? { status: statusFilter as ContactStatus }
      : {}),
  };

  const {
    data: list,
    isLoading: isListLoading,
    isFetching: isListFetching,
  } = useGetContactsQuery(listQuery);

  const { data: stats, isLoading: isStatsLoading } =
    useGetContactStatsQuery(undefined);

  const [updateContact] = useUpdateContactMutation();
  const [deleteContact, { isLoading: isDeleting }] = useDeleteContactMutation();

  const contacts = list?.contacts ?? [];
  const total = list?.meta?.total ?? 0;

  const closeDrawer = () => {
    setOpenId(null);
    // Drop the deep-link id so a refresh does not reopen the message.
    if (searchParams.get("id")) {
      router.replace("/setting/contact-messages", { scroll: false });
    }
  };

  const handleStatusChange = async (
    contact: Contact,
    status: ContactStatus,
  ) => {
    try {
      await updateContact({ id: contact._id, data: { status } }).unwrap();
      toast.success(
        `Message from ${contact.name} ${status === "archived" ? "archived" : `marked ${CONTACT_STATUS_LABELS[status].toLowerCase()}`}`,
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not update the message."));
    }
  };

  const handleDelete = async (contact: Contact) => {
    try {
      await deleteContact(contact._id).unwrap();
      toast.success(`Message from "${contact.name}" deleted`);

      // Deleting the only row on the last page would otherwise leave the table
      // showing an empty page that no longer exists.
      if (contacts.length === 1 && page > 1) {
        setPage(page - 1);
      }
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Could not delete the message. Please try again.",
        ),
      );
    }
  };

  return (
    <div className="min-h-[calc(100dvh-93px)] sm:min-h-[calc(100dvh-109px)] p-3 sm:p-5 rounded-lg border border-border bg-card text-card-foreground">
      {/* Page header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="sm:text-2xl text-xl font-medium">Contact Messages</h1>
          <p className="text-sm text-muted-foreground">
            Messages sent through the website&apos;s contact form — read, reply
            and keep track of them.
          </p>
        </div>
      </div>

      {/* Stats */}
      <ContactStats stats={stats} loading={isStatsLoading} />

      {/* Table */}
      <div className="rounded-xl border border-border bg-card p-3 sm:p-5">
        <ContactListTable
          contacts={contacts}
          total={total}
          loading={isListLoading || isListFetching}
          search={search}
          onSearchChange={handleSearchChange}
          statusFilter={statusFilter}
          onStatusFilterChange={handleStatusFilterChange}
          page={page}
          onPageChange={setPage}
          limit={limit}
          onLimitChange={handleLimitChange}
          onView={(contact) => setOpenId(contact._id)}
          onStatusChange={handleStatusChange}
          onDelete={handleDelete}
          deleting={isDeleting}
        />
      </div>

      {/* View / reply */}
      <ContactViewDrawer contactId={openId} onClose={closeDrawer} />
    </div>
  );
}

export default function ContactMessagesPage() {
  const user = useCurrentAccess();

  return (
    <PermissionGuard
      user={user}
      permissions={[PERMISSIONS.CONTACT_REQUEST_LIST]}
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-destructive/10">
            <Inbox className="w-8 h-8 text-destructive" />
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold text-foreground">
              Access Denied
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              You do not have permission to view contact messages.
            </p>
          </div>
        </div>
      }
    >
      <Suspense>
        <ContactMessages />
      </Suspense>
    </PermissionGuard>
  );
}
