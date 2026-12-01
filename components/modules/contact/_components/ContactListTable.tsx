"use client";

import { useState } from "react";
import { Input } from "@/components/ui";
import { Table, Column } from "@/components/ui/table/Table";
import { SimpleTooltip } from "@/components/ui/tooltip/Tooltip";
import { Archive, ArchiveRestore, Eye, Trash2, UserCircle } from "lucide-react";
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
  CONTACT_STATUS_FILTER_OPTIONS,
  CONTACT_STATUS_LABELS,
  contactStatusStyle,
  timeAgo,
} from "../_data/contact-options";
import type { Contact, ContactStatus } from "../_types/contact.types";

interface ContactListTableProps {
  contacts: Contact[];
  /** Row count across every page — drives the pagination footer. */
  total: number;
  loading?: boolean;
  /** Search / filters / paging are all server-side; this component only reports
   *  the changes and renders whatever the API sent back. */
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  limit: number;
  onLimitChange: (limit: number) => void;
  onView: (contact: Contact) => void;
  onStatusChange?: (contact: Contact, status: ContactStatus) => void;
  onDelete?: (contact: Contact) => Promise<void> | void;
  deleting?: boolean;
  /** Hidden when the admin has no permission to change messages. */
  canManage?: boolean;
}

const ACTION_BUTTON =
  "cursor-pointer center size-8 rounded-lg border border-border bg-card text-muted-foreground transition-all duration-150";

export default function ContactListTable({
  contacts,
  total,
  loading,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  page,
  onPageChange,
  limit,
  onLimitChange,
  onView,
  onStatusChange,
  onDelete,
  deleting,
  canManage = true,
}: ContactListTableProps) {
  const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);

  const columns: Column<Contact>[] = [
    {
      id: "name",
      header: "Sender",
      cell: (value, row) => (
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 shrink-0">
            <UserCircle className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p
              className={`flex items-center gap-1.5 text-sm text-foreground ${
                row.status === "new" ? "font-semibold" : "font-medium"
              }`}
            >
              {/* Unread marker — the inbox convention. */}
              {row.status === "new" && (
                <span className="size-2 shrink-0 rounded-full bg-primary" />
              )}
              <span className="truncate">{row.name}</span>
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {row.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "subject",
      header: "Subject",
      cell: (value, row) => (
        <div className="min-w-0 max-w-xs">
          <p
            className={`truncate text-sm text-foreground ${
              row.status === "new" ? "font-semibold" : ""
            }`}
          >
            {row.subject}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {row.message}
          </p>
        </div>
      ),
    },
    {
      id: "phoneNumber",
      header: "Phone",
      className: "hidden lg:table-cell",
      cell: (value, row) => (
        <p className="text-sm text-muted-foreground">
          {row.phoneNumber || "—"}
        </p>
      ),
    },
    {
      id: "status",
      header: "Status",
      className: "text-center",
      cell: (value, row) => (
        <div className="flex flex-col items-center gap-0.5">
          <span
            className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded capitalize ${contactStatusStyle(
              row.status,
            )}`}
          >
            {CONTACT_STATUS_LABELS[row.status] ?? row.status}
          </span>
          {!!row.replyCount && (
            <span className="text-[10px] text-muted-foreground">
              {row.replyCount} repl{row.replyCount === 1 ? "y" : "ies"}
            </span>
          )}
        </div>
      ),
    },
    {
      id: "createdAt",
      header: "Received",
      className: "hidden md:table-cell",
      cell: (value, row) => (
        <span className="text-sm text-muted-foreground">
          {timeAgo(row.createdAt)}
        </span>
      ),
    },
    {
      id: "actions" as keyof Contact,
      header: "Actions",
      className: "justify-end text-right",
      cell: (value, row) => (
        <div className="flex items-center justify-end gap-1">
          <SimpleTooltip content="View & reply" position="top">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onView(row);
              }}
              className={`${ACTION_BUTTON} hover:border-primary/50 hover:text-primary`}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </SimpleTooltip>

          {canManage && (
            <SimpleTooltip
              content={row.status === "archived" ? "Restore" : "Archive"}
              position="top"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  // Restored messages go back to "read": they were opened
                  // before they were archived.
                  onStatusChange?.(
                    row,
                    row.status === "archived" ? "read" : "archived",
                  );
                }}
                className={`${ACTION_BUTTON} hover:border-warning/50 hover:text-warning`}
              >
                {row.status === "archived" ? (
                  <ArchiveRestore className="w-3.5 h-3.5" />
                ) : (
                  <Archive className="w-3.5 h-3.5" />
                )}
              </button>
            </SimpleTooltip>
          )}

          {canManage && (
            <SimpleTooltip content="Delete" position="top">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setContactToDelete(row);
                }}
                className={`${ACTION_BUTTON} hover:border-destructive/50 hover:text-destructive`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </SimpleTooltip>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
        <h3 className="text-xl font-medium text-foreground">Messages</h3>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search — name, email, phone, subject and message, server-side. */}
          <div className="relative flex-1 sm:w-64">
            <Input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search messages..."
              startIcon={
                <SearchIcon className="w-4 h-4 text-muted-foreground" />
              }
              className="h-10 w-full bg-card border-border"
            />
          </div>

          <div className="relative w-36">
            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className="h-10 rounded-md bg-card text-foreground">
                <SelectValue
                  options={CONTACT_STATUS_FILTER_OPTIONS}
                  placeholder="All Status"
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItems options={CONTACT_STATUS_FILTER_OPTIONS} />
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Table */}
      <Table<Contact>
        data={contacts}
        columns={columns}
        loading={loading}
        pagination
        page={page}
        setPage={onPageChange}
        limit={limit}
        setLimit={onLimitChange}
        totalData={total}
        bordered
        emptyMessage="No messages found"
        emptyDescription="Messages sent through the website's contact form show up here."
        headerColor="bg-muted/60"
        tableClassName="min-w-full"
        onRowClick={(row) => onView(row)}
      />

      {/* Delete Confirmation Modal */}
      <DeleteModal
        title="Are You Sure?"
        text={`Delete the message from "${contactToDelete?.name}"? It will no longer be listed.`}
        deleteModal={!!contactToDelete}
        setDeleteModal={(open) => {
          if (!open) setContactToDelete(null);
        }}
        selectedRow={contactToDelete}
        isLoading={deleting}
        handleDelete={async (row) => {
          if (!row) return;
          await onDelete?.(row);
          setContactToDelete(null);
        }}
      />
    </div>
  );
}
