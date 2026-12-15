"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Plug,
} from "lucide-react";

import { Badge } from "@/components/ui/badge/Badge";
import { Button } from "@/components/ui/button/Button";
import { Input } from "@/components/ui/input/Input";
import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import {
  useCheckRetailerPosMutation,
  useConnectRetailerPosMutation,
  useDisconnectRetailerPosMutation,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import type { PosConnection } from "../_types/retailer-pos.types";
import PosButtonsHelp from "./PosButtonsHelp";
import { DEFAULT_REPORT_WINDOW } from "./reportWindow";

const FORM_ID = "pos-connect-form";

const when = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "never";

/**
 * The first thing on a store's POS page: is its POS connected, and if not, the
 * form to connect it, with the Connect button right at the top. Once connected
 * it shows who it is connected to and the few things an admin may do (test the
 * link, use a different POS, disconnect).
 */
export default function PosConnectionCard({
  shopId,
  data,
}: {
  shopId: string;
  data: PosConnection;
}) {
  const [connectPos, { isLoading: connecting }] =
    useConnectRetailerPosMutation();
  const [checkPos, { isLoading: checking }] = useCheckRetailerPosMutation();
  const [disconnectPos, { isLoading: disconnecting }] =
    useDisconnectRetailerPosMutation();

  const [licenseKey, setLicenseKey] = useState("");
  const [name, setName] = useState("");
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Disconnecting asks twice, in the page itself
  const [sure, setSure] = useState(false);
  // A store that already has its POS keeps the form out of the way
  const [formOpen, setFormOpen] = useState<boolean | null>(null);

  const busy = connecting || checking || disconnecting;
  const connected = data.mode === "own" && data.connected;
  const showForm = formOpen ?? !connected;
  const canConnect = data.panelConfigured;

  const handleConnect = async (event?: FormEvent) => {
    event?.preventDefault();
    setError(null);

    if (licenseKey.trim().length < 8) {
      setError("Enter the license key of the POS panel.");
      return;
    }

    try {
      await connectPos({
        shopId,
        licenseKey: licenseKey.trim(),
        name: name.trim() || undefined,
        reportWindow: DEFAULT_REPORT_WINDOW,
      }).unwrap();
      // The key is not kept on this screen once it has been handed over
      setLicenseKey("");
      setShown(false);
      setFormOpen(false);
      toast.success(
        "POS connected. Departments, then products, then reports are being read in.",
      );
    } catch (failure) {
      setError(getApiErrorMessage(failure, "Could not connect the POS."));
    }
  };

  const handleCheck = async () => {
    try {
      await checkPos(shopId).unwrap();
      toast.success("The POS answered. The connection works.");
    } catch (failure) {
      toast.error(getApiErrorMessage(failure, "Could not check the POS."));
    }
  };

  const handleDisconnect = async () => {
    if (!sure) {
      setSure(true);
      return;
    }

    setSure(false);

    try {
      await disconnectPos(shopId).unwrap();
      setFormOpen(true);
      toast.success("POS disconnected.");
    } catch (failure) {
      toast.error(getApiErrorMessage(failure, "Could not disconnect."));
    }
  };

  const title = connected ? "POS connected" : "Connect this store's POS";
  const text = connected
    ? "This store is linked to its own POS. Its departments, products and reports come in from there. Retwho only reads the POS; it never changes it."
    : data.mode === "default"
      ? "This store has no POS of its own yet, so it is using the server's shared default POS. Paste its own POS license key below to link it."
      : "Nothing is connected yet, so nothing can come in. Paste the POS license key below to start.";

  return (
    <section
      aria-label="POS connection"
      className={cn(
        "rounded-2xl border bg-card shadow-sm",
        connected ? "border-success/30" : "border-primary/30",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full",
              connected
                ? "bg-success/10 text-success"
                : "bg-primary/10 text-primary",
            )}
          >
            {connected ? (
              <CheckCircle2 className="size-5" />
            ) : (
              <Link2 className="size-5" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">{title}</h2>
              <Badge
                variant={
                  connected
                    ? "success"
                    : data.mode === "default"
                      ? "warning"
                      : "secondary"
                }
                appearance="soft"
                size="sm"
                dot
              >
                {connected
                  ? "Connected"
                  : data.mode === "default"
                    ? "Using shared POS"
                    : "Not connected"}
              </Badge>
            </div>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {text}
            </p>
          </div>
        </div>

        {/* The main action is always up here */}
        <div className="flex flex-wrap items-center gap-2">
          {showForm ? (
            <>
              {connected && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setFormOpen(false);
                    setError(null);
                  }}
                  disabled={busy}
                >
                  Cancel
                </Button>
              )}
              <Button
                type="submit"
                form={FORM_ID}
                loading={connecting}
                loadingText="Connecting..."
                disabled={busy || !canConnect}
                startIcon={<Plug className="size-4" />}
              >
                {connected ? "Connect this POS" : "Connect POS"}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={handleCheck}
                loading={checking}
                disabled={busy}
              >
                Test connection
              </Button>
              <Button
                onClick={() => setFormOpen(true)}
                disabled={busy}
                startIcon={<Plug className="size-4" />}
              >
                Use a different POS
              </Button>
            </>
          )}
        </div>
      </div>

      {!canConnect && (
        <p className="mx-4 mb-4 flex items-start gap-2 rounded-lg bg-destructive/5 px-3 py-2 text-xs text-destructive sm:mx-5">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          This server has no POS panel ID set, so connecting is not possible
          yet.
        </p>
      )}

      {data.lastError && (
        <p className="mx-4 mb-4 flex items-start gap-2 rounded-lg bg-destructive/5 px-3 py-2 text-xs text-destructive sm:mx-5">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          Last problem: {data.lastError}
        </p>
      )}

      {/* Connected: who it is, and what an admin may do */}
      {data.mode === "own" && !showForm && (
        <div className="border-t border-border px-4 py-4 sm:px-5">
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">POS name</dt>
              <dd className="mt-0.5 truncate text-sm font-semibold text-foreground">
                {data.name}
              </dd>
            </div>
            <div className="rounded-xl bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">License key</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                {data.licenseHint ?? "not readable"}
              </dd>
            </div>
            <div className="rounded-xl bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">Connected on</dt>
              <dd className="mt-0.5 text-sm font-semibold text-foreground">
                {when(data.lastConnectedAt)}
              </dd>
            </div>
          </dl>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDisconnect}
              loading={disconnecting}
              disabled={busy}
              className={cn(sure && "border-destructive text-destructive")}
            >
              {sure ? "Click again to confirm" : "Disconnect"}
            </Button>
            {sure && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSure(false)}
                disabled={busy}
              >
                Keep it connected
              </Button>
            )}
            <PosButtonsHelp />
          </div>
        </div>
      )}

      {/* Not connected, or switching to a different POS: the form */}
      {showForm && (
        <form
          id={FORM_ID}
          onSubmit={handleConnect}
          className="border-t border-border px-4 py-4 sm:px-5"
        >
          {error && (
            <p
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg bg-destructive/5 px-3 py-2 text-xs text-destructive"
            >
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="pos-license-key"
                className="mb-1 block text-sm font-medium text-foreground"
              >
                POS panel license key <span className="text-red-500">*</span>
              </label>
              <Input
                id="pos-license-key"
                type={shown ? "text" : "password"}
                value={licenseKey}
                onChange={(e) => setLicenseKey(e.target.value)}
                placeholder="Paste the license key"
                autoComplete="off"
                spellCheck={false}
                disabled={busy}
                startIcon={
                  <KeyRound className="size-4 text-muted-foreground" />
                }
                endIcon={
                  <button
                    type="button"
                    onClick={() => setShown((value) => !value)}
                    aria-label={shown ? "Hide the key" : "Show the key"}
                    className="cursor-pointer text-muted-foreground hover:text-foreground"
                  >
                    {shown ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                }
                className="bg-transparent"
              />
            </div>

            <div>
              <label
                htmlFor="pos-name"
                className="mb-1 block text-sm font-medium text-foreground"
              >
                Name <span className="text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="pos-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Main store POS"
                autoComplete="off"
                maxLength={100}
                disabled={busy}
                className="bg-transparent"
              />
            </div>
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            The key is tried with the POS first and saved only if the POS
            accepts it. It is stored scrambled and never shown again except its
            last four characters.
          </p>
        </form>
      )}
    </section>
  );
}
