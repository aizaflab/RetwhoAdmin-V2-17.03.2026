// ─── Contact Module Types ─────────────────────────────────────────────────────
// Mirrors the `/contacts` API — messages sent through the website's contact
// form, and what the admin team does with them.

/**
 * new      — nobody has opened it yet (opening it marks it read)
 * read     — opened, not answered
 * replied  — answered (from the panel, or marked so by hand)
 * archived — nothing more to do
 */
export type ContactStatus = "new" | "read" | "replied" | "archived";

export interface ContactPerson {
  _id: string;
  name?: string;
  email?: string;
}

export interface ContactReply {
  _id: string;
  message: string;
  sentBy?: ContactPerson | null;
  /** False when the mail server refused it — the reply is still on record. */
  emailSent: boolean;
  sentAt: string;
}

/** A row as returned by `GET /contacts` — the replies themselves are left out. */
export interface Contact {
  _id: string;
  name: string;
  email: string;
  phoneNumber?: string | null;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNote?: string | null;
  /** How many replies went out (list rows only). */
  replyCount?: number;
  readAt?: string | null;
  repliedAt?: string | null;
  /** The team-inbox email went out. */
  notificationSent?: boolean;
  /** The visitor's receipt email went out. */
  confirmationSent?: boolean;
  ipAddress?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `GET /contacts/:id` — the full message, replies and handler populated. */
export interface ContactDetail extends Contact {
  replies: ContactReply[];
  handledBy?: ContactPerson | null;
}

export interface ContactUpdatePayload {
  status?: ContactStatus;
  /** `null` or "" clears it. */
  adminNote?: string | null;
}

export interface ContactListMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

export interface ContactListQuery {
  page?: number;
  limit?: number;
  searchTerm?: string;
  status?: ContactStatus;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ContactListResult {
  contacts: Contact[];
  meta: ContactListMeta;
}

/** `GET /contacts/stats` — over every message, independent of the table's filters. */
export interface ContactStats {
  totalContacts: number;
  newContacts: number;
  readContacts: number;
  repliedContacts: number;
  archivedContacts: number;
  receivedThisMonth: number;
  /** Received in the last 24 hours. */
  receivedToday: number;
  /** Messages whose team-inbox email failed. */
  notificationFailed: number;
}
