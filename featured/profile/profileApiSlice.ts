import { apiSlice } from "../api/apiSlice";

import type {
  ChangePasswordPayload,
  LoginHistoryQuery,
  LoginHistoryResult,
  TwoFactorSetup,
  TwoFactorStatus,
} from "@/components/modules/profile";

// The signed-in admin's own account, under `/admin/employees`. The profile
// itself is read by `useGetProfileQuery` (featured/user) — the header uses it
// too — so updates here invalidate its "user" tag.

interface Envelope<T> {
  status?: boolean;
  statusCode?: number;
  message?: string;
  meta?: LoginHistoryResult["meta"];
  data?: T;
}

const profileApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // PATCH : name, phone and photo. Multipart — build the body with
    // `buildMediaFormData`. Email is the login identity and cannot change here.
    updateMyProfile: builder.mutation({
      query: (body: FormData) => ({
        url: "/admin/employees/me",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["user", "employees"],
    }),

    // POST : needs the current password. A wrong one is a 400, not a 401, so
    // the panel does not sign the user out over a typo.
    changeMyPassword: builder.mutation({
      query: (body: ChangePasswordPayload) => ({
        url: "/admin/employees/auth/change-password",
        method: "POST",
        body,
      }),
    }),

    // ── Two-factor authentication ──────────────────────────────────────────
    getTwoFactorStatus: builder.query({
      query: () => ({ url: "/admin/employees/me/2fa" }),
      transformResponse: (response: Envelope<TwoFactorStatus>) =>
        response?.data,
      providesTags: ["two-factor"],
    }),

    // A fresh secret + QR code. Nothing changes until `enable` confirms a code.
    setupTwoFactor: builder.mutation({
      query: () => ({ url: "/admin/employees/me/2fa/setup", method: "POST" }),
      transformResponse: (response: Envelope<TwoFactorSetup>) => response?.data,
    }),

    // Returns the recovery codes — the only time they are ever shown.
    enableTwoFactor: builder.mutation({
      query: (code: string) => ({
        url: "/admin/employees/me/2fa/enable",
        method: "POST",
        body: { code },
      }),
      transformResponse: (response: Envelope<TwoFactorStatus>) =>
        response?.data,
      invalidatesTags: ["two-factor", "user", "employees"],
    }),

    disableTwoFactor: builder.mutation({
      query: (password: string) => ({
        url: "/admin/employees/me/2fa/disable",
        method: "POST",
        body: { password },
      }),
      transformResponse: (response: Envelope<TwoFactorStatus>) =>
        response?.data,
      invalidatesTags: ["two-factor", "user", "employees"],
    }),

    regenerateRecoveryCodes: builder.mutation({
      query: (password: string) => ({
        url: "/admin/employees/me/2fa/recovery-codes",
        method: "POST",
        body: { password },
      }),
      transformResponse: (response: Envelope<TwoFactorStatus>) =>
        response?.data,
      invalidatesTags: ["two-factor"],
    }),

    // ── Sign-in history ────────────────────────────────────────────────────
    getMyLoginHistory: builder.query({
      query: (params: LoginHistoryQuery = {}) => {
        const search = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined && value !== "" && value !== "all") {
            search.set(key, String(value));
          }
        });
        const qs = search.toString();
        return {
          url: `/admin/employees/me/login-history${qs ? `?${qs}` : ""}`,
        };
      },
      transformResponse: (
        response: Envelope<Omit<LoginHistoryResult, "meta">>,
      ): LoginHistoryResult => ({
        rows: response?.data?.rows ?? [],
        summary: response?.data?.summary ?? {
          failedLast30Days: 0,
          lastSuccessAt: null,
          lastSuccessIp: null,
        },
        meta: response?.meta ?? { page: 1, limit: 10, total: 0, totalPage: 1 },
      }),
      providesTags: ["login-history"],
    }),
  }),
});

export const {
  useUpdateMyProfileMutation,
  useChangeMyPasswordMutation,
  useGetTwoFactorStatusQuery,
  useSetupTwoFactorMutation,
  useEnableTwoFactorMutation,
  useDisableTwoFactorMutation,
  useRegenerateRecoveryCodesMutation,
  useGetMyLoginHistoryQuery,
} = profileApiSlice;
