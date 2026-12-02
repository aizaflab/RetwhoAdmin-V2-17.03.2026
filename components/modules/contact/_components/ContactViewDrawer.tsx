"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Mail,
  Phone,
  Send,
  UserCircle,
} from "lucide-react";
import { SimpleSelect, Textarea } from "@/components/ui";
import { Button } from "@/components/ui/button/Button";
import { Drawer } from "@/components/ui/drawer/Drawer";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import {
  useGetContactQuery,
  useReplyContactMutation,
  useUpdateContactMutation,
} from "@/featured/contact/contactApiSlice";
import { getApiErrorMessage } from "@/lib/apiError";

import {
  CONTACT_STATUS_LABELS,
  CONTACT_STATUS_OPTIONS,
  contactStatusStyle,
  formatDateTime,
} from "../_data/contact-options";
import type { ContactDetail, ContactStatus } from "../_types/contact.types";

interface ContactViewDrawerProps {
  /** The message to show; null closes the drawer. */
  contactId: string | null;
  onClose: () => void;
  /** Hidden when the admin has no permission to change messages. */
  canManage?: boolean;
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/30 p-3">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="text-sm wrap-break-word text-foreground">{value}</span>
    </div>
  );
}

/**
 * One message in full: what was sent, by whom, and what has been done about
 * it — the status, a private note, and every reply. Replying emails the
 * visitor directly and marks the message replied.
 */
export default function ContactViewDrawer({
  contactId,
  onClose,
  canManage = true,
}: ContactViewDrawerProps) {
  const [reply, setReply] = useState("");
  const [note, setNote] = useState<string | null>(null);

  // Held after close so the content stays put while the drawer slides out.
  // Opening a different message starts its drafts from scratch.
  const [lastId, setLastId] = useState(contactId);
  if (contactId && contactId !== lastId) {
    setLastId(contactId);
    setReply("");
    setNote(null);
  }
  const shownId = contactId ?? lastId;

  const { data, isLoading, isError, error } = useGetContactQuery(shownId!, {
    skip: !shownId,
  });
  const [updateContact, { isLoading: saving }] = useUpdateContactMutation();
  const [replyContact, { isLoading: replying }] = useReplyContactMutation();

  const contact = data as ContactDetail | undefined;
  const noteValue = note ?? contact?.adminNote ?? "";
  const noteDirty = note !== null && note !== (contact?.adminNote ?? "");

  const changeStatus = async (status: ContactStatus) => {
    if (!contact || status === contact.status) return;
    try {
      await updateContact({ id: contact._id, data: { status } }).unwrap();
      toast.success(`Marked as ${CONTACT_STATUS_LABELS[status].toLowerCase()}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not update the status."));
    }
  };

  const saveNote = async () => {
    if (!contact) return;
    try {
      await updateContact({
        id: contact._id,
        data: { adminNote: noteValue.trim() || null },
      }).unwrap();
      setNote(null);
      toast.success("Note saved");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not save the note."));
    }
  };

  const sendReply = async () => {
    if (!contact || reply.trim().length < 2) return;
    try {
      await replyContact({ id: contact._id, message: reply.trim() }).unwrap();
      setReply("");
      toast.success(`Reply emailed to ${contact.email}`);
    } catch (err) {
      // The server keeps a failed reply on record (marked not delivered), so
      // the draft is kept too — the admin can fix the mail settings and resend.
      toast.error(getApiErrorMessage(err, "Could not send the reply."));
    }
  };

  return (
    <Drawer
      open={!!contactId}
      onClose={onClose}
      size="xl"
      title="Message Details"
      description={
        contact ? `Received ${formatDateTime(contact.createdAt)}` : undefined
      }
    >
      {isLoading || !contact ? (
        isError ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {getApiErrorMessage(error, "Could not load this message.")}
          </p>
        ) : (
          <div className="space-y-4">
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        )
      ) : (
        <div className="space-y-5">
          {/* Sender header — status opposite the name. */}
          <div className="flex items-center gap-4 rounded-xl border border-border bg-linear-to-r from-primary/5 to-transparent p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 ring-2 ring-primary/20">
              <UserCircle className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold text-foreground">
                {contact.name}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex items-center gap-1 hover:text-primary"
                >
                  <Mail className="size-3.5" />
                  {contact.email}
                </a>
                {contact.phoneNumber && (
                  <a
                    href={`tel:${contact.phoneNumber}`}
                    className="inline-flex items-center gap-1 hover:text-primary"
                  >
                    <Phone className="size-3.5" />
                    {contact.phoneNumber}
                  </a>
                )}
              </div>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${contactStatusStyle(
                contact.status,
              )}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {CONTACT_STATUS_LABELS[contact.status]}
            </span>
          </div>

          {/* The message itself */}
          <div className="rounded-xl border border-border p-4">
            <p className="mb-2 text-sm font-semibold text-foreground">
              {contact.subject}
            </p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
              {contact.message}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailRow
              label="Handled By"
              value={contact.handledBy?.name ?? "—"}
            />
            <DetailRow
              label="Replied At"
              value={formatDateTime(contact.repliedAt)}
            />
            <DetailRow
              label="Team Inbox Email"
              value={
                contact.notificationSent ? (
                  <span className="inline-flex items-center gap-1 text-success">
                    <CheckCircle2 className="size-3.5" /> Delivered
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-warning">
                    <AlertTriangle className="size-3.5" /> Not delivered
                  </span>
                )
              }
            />
            <DetailRow
              label="Receipt to Sender"
              value={
                contact.confirmationSent ? (
                  <span className="inline-flex items-center gap-1 text-success">
                    <CheckCircle2 className="size-3.5" /> Delivered
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-warning">
                    <AlertTriangle className="size-3.5" /> Not delivered
                  </span>
                )
              }
            />
          </div>

          {/* Status + private note */}
          {canManage && (
            <div className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-foreground">Status</p>
                <div className="sm:w-48">
                  <SimpleSelect
                    options={CONTACT_STATUS_OPTIONS}
                    value={contact.status}
                    onChange={(value) => changeStatus(value as ContactStatus)}
                    disabled={saving}
                    className="h-10 rounded-md bg-card"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-semibold text-foreground">
                  Internal note
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                    Only the admin team sees this
                  </span>
                </p>
                <Textarea
                  value={noteValue}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What was done about it — a call back, a ticket number…"
                  rows={3}
                  maxLength={2000}
                />
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!noteDirty || saving}
                    loading={saving && noteDirty}
                    onClick={saveNote}
                  >
                    Save note
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Reply thread */}
          <div className="space-y-3">
            <p className="text-sm font-semibold text-foreground">
              Replies ({contact.replies?.length ?? 0})
            </p>

            {(contact.replies ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No replies yet.</p>
            ) : (
              <ul className="space-y-2">
                {contact.replies.map((r) => (
                  <li
                    key={r._id}
                    className="rounded-lg border border-border bg-muted/30 p-3"
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>
                        {r.sentBy?.name ?? "Admin"} · {formatDateTime(r.sentAt)}
                      </span>
                      {r.emailSent ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2 className="size-3" /> Emailed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-destructive">
                          <AlertTriangle className="size-3" /> Not delivered
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-foreground">
                      {r.message}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            {canManage && (
              <div className="space-y-2 rounded-xl border border-border p-4">
                <p className="text-sm font-semibold text-foreground">
                  Reply to {contact.name}
                </p>
                <Textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={`Write your answer — it is emailed to ${contact.email}.`}
                  rows={5}
                  maxLength={10000}
                />
                <div className="flex justify-end">
                  <Button
                    onClick={sendReply}
                    disabled={reply.trim().length < 2 || replying}
                    loading={replying}
                  >
                    <Send className="size-4" />
                    Send reply
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}
