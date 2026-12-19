"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Plug,
  ShieldCheck,
  Unplug,
} from "lucide-react";

import { Button } from "@/components/ui/button/Button";
import { Input } from "@/components/ui/input/Input";
import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import {
  useCheckRetailerPosMutation,
  useConnectRetailerPosMutation,
  useDisconnectRetailerPosMutation,
  useGetRetailerPosReportsQuery,
} from "@/featured/retailer-pos/retailerPosApiSlice";

import type { PosConnection } from "../_types/retailer-pos.types";
import PosButtonsHelp from "./PosButtonsHelp";
import { DEFAULT_REPORT_WINDOW, describeWindow } from "./reportWindow";

const FORM_ID = "pos-connect-form";

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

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
  // Already loaded by the page, so this reads the same copy
  const { data: report } = useGetRetailerPosReportsQuery(shopId);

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
    ? "Data comes in from this store's own POS. Retwho only reads it."
    : data.mode === "default"
      ? "Using the server's shared POS. Add this store's own license key below."
      : "Nothing is connected yet. Paste the POS license key below to start.";

  const alert =
    "mx-4 mb-4 flex items-start gap-2 rounded-md border border-destructive/20 border-l-2 border-l-destructive bg-destructive/5 px-3 py-2 text-xs text-destructive";

  return (
    <section
      aria-label="POS connection"
      className="flex h-full flex-col rounded-lg border border-border bg-card"
    >
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-md",
              connected
                ? "bg-success/10 text-success"
                : "bg-muted text-muted-foreground",
            )}
          >
            {connected ? (
              <CheckCircle2 className="size-4.5" />
            ) : (
              <Link2 className="size-4.5" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-base font-semibold text-foreground">
                {title}
              </h2>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                  connected
                    ? "bg-success/10 text-success"
                    : data.mode === "default"
                      ? "bg-warning/15 text-warning-foreground"
                      : "bg-muted text-muted-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "size-1.5 rounded-full",
                    connected
                      ? "bg-success"
                      : data.mode === "default"
                        ? "bg-warning"
                        : "bg-muted-foreground",
                  )}
                />
                {connected
                  ? "Connected"
                  : data.mode === "default"
                    ? "Using shared POS"
                    : "Not connected"}
              </span>
            </div>
            <p
              className="mt-0.5 truncate text-xs text-muted-foreground"
              title={text}
            >
              {text}
            </p>
          </div>
        </div>

        {/* The main action is always up here */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {showForm ? (
            <>
              {connected && (
                <Button
                  variant="ghost"
                  size="sm"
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
                size="sm"
                form={FORM_ID}
                loading={connecting}
                loadingText="Connecting..."
                disabled={busy || !canConnect}
                startIcon={<Plug className="size-3.5" />}
              >
                {connected ? "Connect this POS" : "Connect POS"}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCheck}
                loading={checking}
                disabled={busy}
                startIcon={<Activity className="size-3.5" />}
              >
                Test connection
              </Button>
              <Button
                size="sm"
                onClick={() => setFormOpen(true)}
                disabled={busy}
                startIcon={<Plug className="size-3.5" />}
              >
                Use a different POS
              </Button>
            </>
          )}
        </div>
      </div>

      {!canConnect && (
        <p className={alert}>
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          This server has no POS panel ID set, so connecting is not possible
          yet.
        </p>
      )}

      {data.lastError && (
        <p className={alert}>
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          Last problem: {data.lastError}
        </p>
      )}

      {/* Connected: who it is, and what an admin may do */}
      {data.mode === "own" && !showForm && (
        <>
          <dl className="grid grid-cols-1 gap-2 px-4 pb-4 sm:grid-cols-3">
            {[
              { label: "POS name", value: data.name, mono: false },
              {
                label: "License key",
                value: data.licenseHint ?? "not readable",
                mono: true,
              },
              {
                label: "Connected on",
                value: when(data.lastConnectedAt),
                mono: false,
              },
              {
                label: "Status",
                value: data.status
                  ? data.status.charAt(0).toUpperCase() + data.status.slice(1)
                  : "Connected",
                mono: false,
              },
              {
                label: "Report history",
                value: capitalize(describeWindow(report?.window)),
                mono: false,
              },
              {
                label: "Last read",
                value:
                  report?.status === "running"
                    ? "Reading now…"
                    : report?.finishedAt
                      ? when(report.finishedAt)
                      : "Not yet",
                mono: false,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-md border border-border/60 bg-muted/30 px-3 py-2"
              >
                <dt className="text-[11px] text-muted-foreground">
                  {item.label}
                </dt>
                <dd
                  className={cn(
                    "mt-0.5 truncate text-sm font-medium text-foreground",
                    item.mono && "font-mono tracking-wide",
                  )}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-border/60 bg-muted/20 px-4 py-2.5">
            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              Read only. Nothing is changed at the POS from here.
            </p>
            <div className="flex flex-wrap items-center gap-1">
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
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDisconnect}
                loading={disconnecting}
                disabled={busy}
                startIcon={<Unplug className="size-3.5" />}
                className={cn(
                  "text-muted-foreground hover:text-destructive",
                  sure && "text-destructive",
                )}
              >
                {sure ? "Click again to confirm" : "Disconnect"}
              </Button>
              <PosButtonsHelp />
            </div>
          </div>
        </>
      )}

      {/* Not connected, or switching to a different POS: the form */}
      {showForm && (
        <form
          id={FORM_ID}
          onSubmit={handleConnect}
          className="border-t border-border/60 p-4"
        >
          {error && (
            <p
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-md border border-destructive/20 border-l-2 border-l-destructive bg-destructive/5 px-3 py-2 text-xs text-destructive"
            >
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="pos-license-key"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                POS panel license key{" "}
                <span className="text-destructive">*</span>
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
                className="mb-1.5 block text-xs font-medium text-foreground"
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

          <p className="mt-3 flex items-start gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="mt-px size-3.5 shrink-0" />
            The key is tried with the POS first and saved only if the POS
            accepts it. It is stored scrambled and never shown again except its
            last four characters.
          </p>
        </form>
      )}
    </section>
  );
}
