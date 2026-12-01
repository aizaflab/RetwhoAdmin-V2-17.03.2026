/**
 * Two-step sign-in, shared by the login form, the verify page and next-auth.
 *
 * When an account has 2FA on, the password step returns a short-lived ticket
 * instead of a session. next-auth's `authorize` can only hand a string back to
 * `signIn()`, so it throws the ticket behind this prefix; the login form
 * recognises it and moves to `/verify-2fa`.
 *
 * The ticket travels between the two pages in sessionStorage — not the URL —
 * so it never lands in browser history, logs or a Referer header.
 */
export const TWO_FACTOR_REQUIRED_PREFIX = "TWO_FACTOR_REQUIRED:";

const STORAGE_KEY = "retwho-admin-2fa";

/** Matches the server's ticket lifetime (TWO_FACTOR_TICKET_EXPIRES). */
export const TWO_FACTOR_TICKET_TTL_MS = 5 * 60 * 1000;

export interface PendingTwoFactor {
  token: string;
  email: string;
  callbackUrl: string;
  /** When the ticket was issued — epoch ms. */
  issuedAt: number;
}

/** The ticket out of a signIn() error, or null when it is a plain failure. */
export function readTwoFactorTicket(error?: string | null): string | null {
  if (!error?.startsWith(TWO_FACTOR_REQUIRED_PREFIX)) return null;
  return error.slice(TWO_FACTOR_REQUIRED_PREFIX.length) || null;
}

export function savePendingTwoFactor(pending: PendingTwoFactor): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
}

/** The pending sign-in, or null when there is none or it has expired. */
export function loadPendingTwoFactor(): PendingTwoFactor | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const pending = JSON.parse(raw) as PendingTwoFactor;
    if (
      !pending?.token ||
      Date.now() - pending.issuedAt > TWO_FACTOR_TICKET_TTL_MS
    ) {
      clearPendingTwoFactor();
      return null;
    }
    return pending;
  } catch {
    return null;
  }
}

export function clearPendingTwoFactor(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}
