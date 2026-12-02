"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronRight,
  History,
  KeyRound,
  ShieldCheck,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import { useGetProfileQuery } from "@/featured/user/userApiSlice";
import { getApiErrorMessage } from "@/lib/apiError";

import type { MyProfile, ProfileTab } from "../_types/profile.types";
import BasicProfileTab from "./tabs/BasicProfileTab";
import ChangePasswordTab from "./tabs/ChangePasswordTab";
import LoginHistoryTab from "./tabs/LoginHistoryTab";
import TwoFactorTab from "./tabs/TwoFactorTab";

const TABS: {
  id: ProfileTab;
  label: string;
  desc: string;
  icon: React.ElementType;
}[] = [
  {
    id: "profile",
    label: "Basic Profile",
    desc: "Name, phone & photo",
    icon: User,
  },
  {
    id: "password",
    label: "Change Password",
    desc: "Update your password",
    icon: KeyRound,
  },
  {
    id: "two-factor",
    label: "Two-Factor Auth",
    desc: "Authenticator app sign-in",
    icon: ShieldCheck,
  },
  {
    id: "history",
    label: "Login History",
    desc: "Recent sign-ins",
    icon: History,
  },
];

/** "Shafik Islam" -> "SI", "Shafik" -> "SH" */
const initialsOf = (name?: string) => {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/**
 * The signed-in admin's (or employee's) own account. The tab lives in the URL
 * (`?tab=`), so a link can open the 2FA or history section directly.
 */
export default function ProfilePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("tab") as ProfileTab | null;
  const activeTab: ProfileTab = TABS.some((t) => t.id === requested)
    ? (requested as ProfileTab)
    : "profile";
  const activeMeta = TABS.find((t) => t.id === activeTab)!;

  const { data, isLoading, isError, error } = useGetProfileQuery(undefined);
  const profile = data as MyProfile | null | undefined;

  const setTab = (tab: ProfileTab) =>
    router.replace(tab === "profile" ? "/profile" : `/profile?tab=${tab}`, {
      scroll: false,
    });

  const renderPanel = () => {
    if (isError) {
      return (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(error, "Could not load your profile.")}
        </p>
      );
    }
    if (isLoading || !profile) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      );
    }
    switch (activeTab) {
      case "profile":
        return <BasicProfileTab profile={profile} />;
      case "password":
        return <ChangePasswordTab />;
      case "two-factor":
        return <TwoFactorTab />;
      case "history":
        return <LoginHistoryTab />;
    }
  };

  return (
    <div className="min-h-[calc(100dvh-93px)] sm:min-h-[calc(100dvh-109px)]">
      <div className="flex flex-col lg:flex-row gap-5">
        {/* ── Sidebar ── */}
        <div className="lg:w-64 shrink-0">
          <div className="rounded-lg border border-border/70 bg-card overflow-hidden lg:sticky top-[90px] lg:min-h-[calc(100dvh-110px)]">
            {/* Who is signed in */}
            <div className="px-4 pt-4 pb-3 border-b border-primary/10 bg-primary/10 flex items-center gap-3">
              {profile?.profileImage?.url ? (
                <Image
                  src={profile.profileImage.url}
                  alt={profile.name}
                  width={36}
                  height={36}
                  className="size-9 rounded-xl object-cover shrink-0"
                  unoptimized
                />
              ) : (
                <div className="size-9 rounded-xl bg-card border border-border center shrink-0">
                  <span className="text-sm font-semibold text-primary">
                    {initialsOf(profile?.name)}
                  </span>
                </div>
              )}
              <div className="min-w-0">
                {isLoading ? (
                  <>
                    <Skeleton shape="text" className="h-3 w-24" />
                    <Skeleton shape="text" className="mt-1.5 h-2.5 w-16" />
                  </>
                ) : (
                  <>
                    <p className="text-xs font-semibold text-foreground truncate">
                      {profile?.name ?? "—"}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {profile?.roleId?.name ?? profile?.email ?? ""}
                    </p>
                  </>
                )}
              </div>
            </div>

            <nav className="p-2 space-y-0.5">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setTab(tab.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 cursor-pointer group",
                      isActive
                        ? "bg-primary/5 text-primary"
                        : "text-foreground hover:bg-muted/60",
                    )}
                  >
                    <div
                      className={cn(
                        "w-8 h-8 rounded-lg center shrink-0 transition-colors",
                        isActive
                          ? "bg-primary/10"
                          : "bg-muted group-hover:bg-primary/10",
                      )}
                    >
                      <tab.icon
                        className={cn(
                          "w-4 h-4",
                          isActive
                            ? "text-primary"
                            : "text-muted-foreground group-hover:text-primary",
                        )}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          "text-xs font-semibold",
                          isActive ? "text-primary" : "",
                        )}
                      >
                        {tab.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate hidden sm:block">
                        {tab.desc}
                      </p>
                    </div>
                    {/* Says at a glance whether the account is protected. */}
                    {tab.id === "two-factor" && profile && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[9px] font-semibold",
                          profile.twoFactor?.enabled
                            ? "bg-success/10 text-success"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {profile.twoFactor?.enabled ? "ON" : "OFF"}
                      </span>
                    )}
                    {isActive && (
                      <ChevronRight className="w-3.5 h-3.5 text-primary shrink-0" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* ── Content Panel ── */}
        <div className="flex-1 min-w-0">
          <div className="rounded-lg border border-border/70 bg-card p-3 sm:p-5">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <activeMeta.icon className="w-5 h-5 text-primary" />
                {activeMeta.label}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeMeta.desc}
              </p>
            </div>
            <div className="h-px bg-border/40 mb-5" />

            {renderPanel()}
          </div>
        </div>
      </div>
    </div>
  );
}
