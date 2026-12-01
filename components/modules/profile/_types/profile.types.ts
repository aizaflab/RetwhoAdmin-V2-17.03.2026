// ─── Profile Module Types ─────────────────────────────────────────────────────
// The signed-in admin's own account: `/admin/employees/me` and friends.

export type ProfileTab = "profile" | "password" | "two-factor" | "history";

/** `GET /admin/employees/me` — the role comes back populated. */
export interface MyProfile {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  profileImage?: { url: string; publicId: string };
  roleId?: { _id: string; name?: string; isSystem?: boolean } | null;
  status: "active" | "inactive";
  isSystem?: boolean;
  lastLoginAt?: string | null;
  twoFactor?: { enabled: boolean; enabledAt?: string | null };
  createdAt: string;
  updatedAt: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface TwoFactorStatus {
  enabled: boolean;
  enabledAt: string | null;
  recoveryCodesRemaining: number;
  /** Present only straight after enable / regenerate — shown once. */
  recoveryCodes?: string[];
}

export interface TwoFactorSetup {
  /** Base32 — for typing in when the QR code cannot be scanned. */
  secret: string;
  otpauthUrl: string;
  /** PNG data URL. */
  qrCode: string;
}

export type LoginHistoryStatus = "success" | "failed";
export type LoginHistoryMethod = "password" | "two_factor" | "recovery_code";

export interface LoginHistoryItem {
  _id: string;
  status: LoginHistoryStatus;
  method: LoginHistoryMethod;
  failureReason?: string | null;
  ip?: string | null;
  /** The raw user-agent string. */
  browser?: string | null;
  device?: string | null;
  createdAt: string;
}

export interface LoginHistoryQuery {
  page?: number;
  limit?: number;
  status?: LoginHistoryStatus | "all";
}

export interface LoginHistoryResult {
  rows: LoginHistoryItem[];
  summary: {
    failedLast30Days: number;
    lastSuccessAt: string | null;
    lastSuccessIp: string | null;
  };
  meta: { page: number; limit: number; total: number; totalPage: number };
}
