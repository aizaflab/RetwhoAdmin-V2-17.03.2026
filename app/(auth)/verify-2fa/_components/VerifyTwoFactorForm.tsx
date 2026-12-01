"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { FieldError, Input, Label, ThemeToggle } from "@/components/ui";
import { Button } from "@/components/ui/button/Button";
import {
  clearPendingTwoFactor,
  loadPendingTwoFactor,
  TWO_FACTOR_TICKET_TTL_MS,
  type PendingTwoFactor,
} from "@/lib/auth/twoFactor";

/**
 * The second sign-in step for accounts with 2FA on: a 6-digit code from the
 * authenticator app, or — for a lost phone — one of the recovery codes.
 * The ticket from the password step waits in sessionStorage; without it (a
 * refresh in another tab, or after five minutes) the only way is back to login.
 */
export default function VerifyTwoFactorForm() {
  const router = useRouter();
  const [pending, setPending] = useState<PendingTwoFactor | null>(null);
  const [checked, setChecked] = useState(false);
  const [useRecovery, setUseRecovery] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // sessionStorage only exists in the browser, so it is read after mount.
  useEffect(() => {
    const found = loadPendingTwoFactor();
    if (!found) {
      router.replace("/login");
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPending(found);
    setChecked(true);
  }, [router]);

  // Countdown to the ticket's expiry — the server refuses it after that.
  useEffect(() => {
    if (!pending) return;
    const tick = () =>
      setSecondsLeft(
        Math.max(
          0,
          Math.round(
            (pending.issuedAt + TWO_FACTOR_TICKET_TTL_MS - Date.now()) / 1000,
          ),
        ),
      );
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [pending]);

  const backToLogin = () => {
    clearPendingTwoFactor();
    router.replace("/login");
  };

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!pending) return;

    const clean = useRecovery ? code.trim() : code.replace(/\s/g, "");
    if (useRecovery ? clean.length < 10 : !/^\d{6}$/.test(clean)) {
      setError(
        useRecovery
          ? "Enter one of your recovery codes, like a1b2c-3d4e5"
          : "Enter the 6-digit code from your authenticator app",
      );
      return;
    }

    setIsLoading(true);
    const result = await signIn("credentials", {
      redirect: false,
      twoFactorToken: pending.token,
      code: clean,
    });

    if (!result || result.error) {
      setIsLoading(false);
      const message = result?.error || "Unable to verify. Please try again.";
      // The ticket is dead — another code would not help.
      if (/expired|sign in again|not found or inactive/i.test(message)) {
        toast.error(message);
        backToLogin();
        return;
      }
      setError(message);
      return;
    }

    clearPendingTwoFactor();
    toast.success("Signed in successfully");
    router.replace(pending.callbackUrl || "/");
    router.refresh();
  }

  if (!checked || !pending) {
    return <div className="flex-1" />;
  }

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative overflow-hidden isolate">
      <div className="w-full max-w-sm relative z-10">
        <div className="w-12 h-12 rounded-xl center mb-4 mx-auto border bg-primary/5 border-primary/50 text-primary">
          <ShieldCheck />
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-foreground">
            Two-factor verification
          </h1>
          <p className="text-sm text-muted-foreground">
            {useRecovery
              ? "Enter one of the recovery codes you saved. Each works once."
              : "Open your authenticator app and enter the 6-digit code."}
          </p>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            Signing in as <strong>{pending.email}</strong>
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="code">
              {useRecovery ? "Recovery code" : "Authentication code"}
            </Label>
            <Input
              id="code"
              name="code"
              value={code}
              onChange={(e) => {
                const value = e.target.value;
                setCode(
                  useRecovery
                    ? value.slice(0, 20)
                    : value.replace(/[^\d\s]/g, "").slice(0, 7),
                );
                setError(null);
              }}
              inputMode={useRecovery ? "text" : "numeric"}
              autoComplete="one-time-code"
              autoFocus
              placeholder={useRecovery ? "a1b2c-3d4e5" : "123 456"}
              aria-invalid={error ? true : undefined}
              className="h-12 text-center font-mono text-lg tracking-[0.3em]"
            />
            {error && <FieldError>{error}</FieldError>}
          </div>

          <Button
            type="submit"
            className="w-full h-11"
            loading={isLoading}
            disabled={isLoading || secondsLeft === 0}
          >
            {isLoading ? "Verifying..." : "Verify & sign in"}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            {secondsLeft > 0 ? (
              <>
                This step expires in {minutes}:{seconds}
              </>
            ) : (
              <>
                This step has expired.{" "}
                <button
                  type="button"
                  onClick={backToLogin}
                  className="cursor-pointer font-medium text-primary hover:underline"
                >
                  Sign in again
                </button>
              </>
            )}
          </p>

          <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
            <Link
              href="/login"
              onClick={() => clearPendingTwoFactor()}
              className="inline-flex items-center gap-1.5 text-foreground transition-colors hover:text-primary"
            >
              <ArrowLeft className="size-3.5" /> Back to login
            </Link>
            <button
              type="button"
              onClick={() => {
                setUseRecovery((v) => !v);
                setCode("");
                setError(null);
              }}
              className="cursor-pointer text-foreground transition-colors hover:text-primary"
            >
              {useRecovery ? "Use authenticator app" : "Use a recovery code"}
            </button>
          </div>
        </form>
      </div>

      <div className="absolute top-2 right-2">
        <ThemeToggle />
      </div>
    </div>
  );
}
