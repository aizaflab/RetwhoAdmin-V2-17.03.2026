"use client";

import { useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  AlertTriangle,
  Copy,
  Download,
  KeyRound,
  ShieldCheck,
  ShieldOff,
  Smartphone,
} from "lucide-react";
import { Dialog, FieldError, Input } from "@/components/ui";
import { Button } from "@/components/ui/button/Button";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import {
  useDisableTwoFactorMutation,
  useEnableTwoFactorMutation,
  useGetTwoFactorStatusQuery,
  useRegenerateRecoveryCodesMutation,
  useSetupTwoFactorMutation,
} from "@/featured/profile/profileApiSlice";
import { getApiErrorMessage } from "@/lib/apiError";

import type { TwoFactorSetup } from "../../_types/profile.types";
import { PasswordField } from "../shared/PasswordField";
import { Section } from "../shared/Section";

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

/** Shown once, right after enabling or regenerating — never retrievable again. */
function RecoveryCodes({
  codes,
  onDone,
}: {
  codes: string[];
  onDone: () => void;
}) {
  const text = codes.join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Recovery codes copied");
    } catch {
      toast.error("Could not copy — select and copy them by hand.");
    }
  };

  const download = () => {
    const blob = new Blob(
      [
        `Retwho Admin — two-factor recovery codes\nGenerated ${new Date().toLocaleString()}\n\nEach code works once.\n\n${text}\n`,
      ],
      { type: "text/plain" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "retwho-admin-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 rounded-xl border border-warning/40 bg-warning/5 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" />
        <div>
          <p className="text-sm font-semibold text-foreground">
            Save your recovery codes now
          </p>
          <p className="text-xs text-muted-foreground">
            If you lose your phone, each of these lets you sign in once. They
            will not be shown again.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-card p-3 font-mono text-sm sm:grid-cols-4">
        {codes.map((code) => (
          <span key={code} className="text-center tracking-wider">
            {code}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          <Copy className="size-3.5" /> Copy
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={download}>
          <Download className="size-3.5" /> Download
        </Button>
        <Button type="button" size="sm" onClick={onDone}>
          I have saved them
        </Button>
      </div>
    </div>
  );
}

export default function TwoFactorTab() {
  const {
    data: status,
    isLoading,
    isError,
    error,
  } = useGetTwoFactorStatusQuery(undefined);
  const [setupTwoFactor, { isLoading: settingUp }] =
    useSetupTwoFactorMutation();
  const [enableTwoFactor, { isLoading: enabling }] =
    useEnableTwoFactorMutation();
  const [disableTwoFactor, { isLoading: disabling }] =
    useDisableTwoFactorMutation();
  const [regenerate, { isLoading: regenerating }] =
    useRegenerateRecoveryCodesMutation();

  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [freshCodes, setFreshCodes] = useState<string[] | null>(null);

  // One password dialog, for both "turn off" and "new recovery codes".
  const [passwordFor, setPasswordFor] = useState<
    "disable" | "regenerate" | null
  >(null);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const startSetup = async () => {
    try {
      const result = await setupTwoFactor(undefined).unwrap();
      setSetup(result ?? null);
      setCode("");
      setCodeError(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not start the setup."));
    }
  };

  const confirmSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.replace(/\s/g, ""))) {
      setCodeError("Enter the 6-digit code from the app");
      return;
    }
    try {
      const result = await enableTwoFactor(code.replace(/\s/g, "")).unwrap();
      setSetup(null);
      setFreshCodes(result?.recoveryCodes ?? null);
      toast.success("Two-factor authentication is on");
    } catch (err) {
      setCodeError(getApiErrorMessage(err, "That code is not right."));
    }
  };

  const closePasswordDialog = () => {
    setPasswordFor(null);
    setPassword("");
    setPasswordError(null);
  };

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setPasswordError("Enter your password");
      return;
    }
    try {
      if (passwordFor === "disable") {
        await disableTwoFactor(password).unwrap();
        toast.success("Two-factor authentication is off");
      } else {
        const result = await regenerate(password).unwrap();
        setFreshCodes(result?.recoveryCodes ?? null);
        toast.success("New recovery codes generated");
      }
      closePasswordDialog();
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, "Password is incorrect."));
    }
  };

  if (isError) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {getApiErrorMessage(error, "Could not load your two-factor settings.")}
      </p>
    );
  }

  if (isLoading || !status) {
    return <Skeleton className="h-40 w-full rounded-xl" />;
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Current state */}
      <div
        className={`flex items-start gap-4 rounded-xl border p-4 ${
          status.enabled
            ? "border-success/30 bg-success/5"
            : "border-border bg-muted/30"
        }`}
      >
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
            status.enabled ? "bg-success/10" : "bg-muted"
          }`}
        >
          {status.enabled ? (
            <ShieldCheck className="size-5 text-success" />
          ) : (
            <ShieldOff className="size-5 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">
            Two-factor authentication is {status.enabled ? "on" : "off"}
          </p>
          <p className="text-xs text-muted-foreground">
            {status.enabled
              ? `On since ${formatDate(status.enabledAt)}. After your password, sign-in asks for a code from your authenticator app. ${status.recoveryCodesRemaining} recovery code${status.recoveryCodesRemaining === 1 ? "" : "s"} left.`
              : "Add a second step to sign-in: after your password, enter a 6-digit code from an authenticator app such as Google Authenticator, Microsoft Authenticator or Authy."}
          </p>
        </div>
      </div>

      {freshCodes && (
        <RecoveryCodes codes={freshCodes} onDone={() => setFreshCodes(null)} />
      )}

      {/* Off → set up */}
      {!status.enabled && !setup && (
        <div className="flex justify-end">
          <Button onClick={startSetup} loading={settingUp}>
            <Smartphone className="size-4" />
            Set up two-factor authentication
          </Button>
        </div>
      )}

      {!status.enabled && setup && (
        <Section
          title="Connect your authenticator app"
          desc="1. Scan the QR code with the app.  2. Enter the 6-digit code it shows."
        >
          <form
            onSubmit={confirmSetup}
            className="flex flex-col gap-5 sm:flex-row sm:items-start"
            noValidate
          >
            <div className="shrink-0 rounded-xl border border-border bg-white p-2">
              <Image
                src={setup.qrCode}
                alt="Two-factor QR code"
                width={180}
                height={180}
                unoptimized
              />
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Can&apos;t scan? Enter this key in the app:
                </p>
                <p className="mt-1 break-all rounded-md border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-xs tracking-wider">
                  {setup.secret.match(/.{1,4}/g)?.join(" ")}
                </p>
              </div>
              <div className="space-y-1.5">
                <Input
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/[^\d\s]/g, "").slice(0, 7));
                    setCodeError(null);
                  }}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123 456"
                  className="h-11 text-center font-mono text-lg tracking-[0.3em]"
                  aria-invalid={codeError ? true : undefined}
                  autoFocus
                />
                {codeError && <FieldError>{codeError}</FieldError>}
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSetup(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={enabling}>
                  Verify &amp; turn on
                </Button>
              </div>
            </div>
          </form>
        </Section>
      )}

      {/* On → manage */}
      {status.enabled && (
        <Section
          title="Manage"
          desc="Both actions ask for your password first."
        >
          <div className="space-y-3">
            <div className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Recovery codes
                </p>
                <p className="text-xs text-muted-foreground">
                  Make a new set if you used some or lost the old ones — the old
                  set stops working.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPasswordFor("regenerate")}
              >
                <KeyRound className="size-3.5" /> New codes
              </Button>
            </div>
            <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Turn off two-factor authentication
                </p>
                <p className="text-xs text-muted-foreground">
                  Sign-in goes back to just your password.
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setPasswordFor("disable")}
              >
                <ShieldOff className="size-3.5" /> Turn off
              </Button>
            </div>
          </div>
        </Section>
      )}

      <Dialog
        open={!!passwordFor}
        onClose={closePasswordDialog}
        size="small"
        title={
          passwordFor === "disable"
            ? "Turn off two-factor authentication?"
            : "Generate new recovery codes?"
        }
        description="Confirm with your password."
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={closePasswordDialog}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="two-factor-password-form"
              variant={passwordFor === "disable" ? "destructive" : "default"}
              loading={disabling || regenerating}
            >
              {passwordFor === "disable" ? "Turn off" : "Generate"}
            </Button>
          </div>
        }
      >
        <form
          id="two-factor-password-form"
          onSubmit={submitPassword}
          className="space-y-1.5"
          noValidate
        >
          <PasswordField
            label="Password"
            value={password}
            onChange={(value) => {
              setPassword(value);
              setPasswordError(null);
            }}
          />
          {passwordError && <FieldError>{passwordError}</FieldError>}
        </form>
      </Dialog>
    </div>
  );
}
