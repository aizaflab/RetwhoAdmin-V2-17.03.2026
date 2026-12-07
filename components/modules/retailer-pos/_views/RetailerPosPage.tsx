"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  MapPin,
  Plug,
  Store,
} from "lucide-react";

import {
  PermissionGuard,
  useCurrentAccess,
} from "@/components/modules/access-control";
import { PERMISSIONS } from "@/components/modules/access-control/_config/permission";
import { Button } from "@/components/ui/button/Button";
import { Input } from "@/components/ui/input/Input";
import { SearchSelect } from "@/components/ui/select/SearchSelect";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import {
  useCheckRetailerPosMutation,
  useConnectRetailerPosMutation,
  useDisconnectRetailerPosMutation,
  useGetRetailerPosQuery,
  useGetRetailerPosReportsQuery,
  useGetRetailerPosRunsQuery,
  useGetRetailerPosStoredQuery,
} from "@/featured/retailer-pos/retailerPosApiSlice";
import {
  useGetStoreOptionsQuery,
  useGetStoreQuery,
} from "@/featured/store/storeApiSlice";

import PosButtonsHelp from "../_components/PosButtonsHelp";
import PosSyncSteps from "../_components/PosSyncSteps";
import PosWritePolicy from "../_components/PosWritePolicy";
import ReportWindowPicker from "../_components/ReportWindowPicker";
import RetailerPosOverview from "../_components/RetailerPosOverview";
import SavedInRetwho from "../_components/SavedInRetwho";
import SetAsideRecords from "../_components/SetAsideRecords";
import SetupJourney from "../_components/SetupJourney";
import type { PosConnection, ReportWindow } from "../_types/retailer-pos.types";

const MODE: Record<
  PosConnection["mode"],
  { title: string; text: string; badge: string }
> = {
  own: {
    title: "Connected to its own POS",
    text: "Reports, departments and products are read from this store's POS.",
    badge: "bg-success/10 text-success",
  },
  default: {
    title: "Using the shared default POS",
    text: "This store has no POS of its own yet. It is reading the server's default POS panel. Connect its own POS below.",
    badge: "bg-warning/10 text-warning",
  },
  none: {
    title: "No POS connected",
    text: "Nothing is connected, so there is nothing to read. Connect the POS below.",
    badge: "bg-muted text-muted-foreground",
  },
};

const when = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "never";

/** Everything for one retailer: where it stands, how to connect, what came in. */
function RetailerPos({ shopId }: { shopId: string }) {
  const { data, isLoading, isError, refetch } = useGetRetailerPosQuery(shopId);
  const { data: report } = useGetRetailerPosReportsQuery(shopId);
  const { data: runs } = useGetRetailerPosRunsQuery(shopId);
  // Looked at again while the reports are being read, and once more when they
  // finish, so the saved counts never stay behind the progress above
  const { data: stored, refetch: refetchStored } = useGetRetailerPosStoredQuery(
    shopId,
    {
      pollingInterval: report?.status === "running" ? 3000 : 0,
    },
  );

  useEffect(() => {
    if (report?.status === "done") refetchStored();
  }, [report?.status, report?.finishedAt, refetchStored]);
  const [connectPos, { isLoading: connecting }] =
    useConnectRetailerPosMutation();
  const [checkPos, { isLoading: checking }] = useCheckRetailerPosMutation();
  const [disconnectPos, { isLoading: disconnecting }] =
    useDisconnectRetailerPosMutation();

  const [licenseKey, setLicenseKey] = useState("");
  const [name, setName] = useState("");
  const [shown, setShown] = useState(false);
  const [reportWindow, setReportWindow] = useState<ReportWindow>({
    days: 7,
    kinds: ["shift", "day"],
  });
  const [error, setError] = useState<string | null>(null);
  // Disconnecting asks twice, in the page itself
  const [sure, setSure] = useState(false);
  // A store that already has its POS keeps the form out of the way
  const [formOpen, setFormOpen] = useState<boolean | null>(null);

  const busy = connecting || checking || disconnecting;

  const handleConnect = async () => {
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
        reportWindow,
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

  if (isLoading) {
    return (
      <div aria-busy="true" className="space-y-4">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <AlertTriangle className="size-8 text-muted-foreground" />
        <p className="text-sm font-semibold">
          Could not read this store&apos;s POS connection.
        </p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const mode = MODE[data.mode];
  const connected = data.mode === "own" && data.connected;
  const showForm = formOpen ?? !connected;

  return (
    <div className="space-y-4">
      <SetupJourney shopId={shopId} connection={data} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Left: what comes in, and what is saved */}
        <div className="space-y-4 xl:col-span-2">
          <PosSyncSteps shopId={shopId} />

          <SavedInRetwho stored={stored} />

          <SetAsideRecords run={runs?.[0]} />
        </div>

        {/* Right: the connection */}
        <div className="space-y-4">
          <PosWritePolicy shopId={shopId} />

          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full",
                  mode.badge,
                )}
              >
                {connected ? (
                  <CheckCircle2 className="size-5" />
                ) : (
                  <Link2 className="size-5" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {mode.title}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {mode.text}
                </p>
              </div>
            </div>

            {data.mode === "own" && (
              <dl className="mt-4 space-y-1.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">POS name</dt>
                  <dd className="font-medium text-foreground">{data.name}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">License key</dt>
                  <dd className="font-mono font-medium text-foreground">
                    {data.licenseHint ?? "not readable"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Connected on</dt>
                  <dd className="text-right font-medium text-foreground">
                    {when(data.lastConnectedAt)}
                  </dd>
                </div>
              </dl>
            )}

            {data.lastError && (
              <p className="mt-3 rounded-lg bg-destructive/5 px-3 py-2 text-xs text-destructive">
                Last problem: {data.lastError}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {data.mode === "own" && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCheck}
                    loading={checking}
                    disabled={busy}
                  >
                    Test connection
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDisconnect}
                    loading={disconnecting}
                    disabled={busy}
                    className={cn(
                      sure && "border-destructive text-destructive",
                    )}
                  >
                    {sure ? "Click again to confirm" : "Disconnect"}
                  </Button>
                </>
              )}
              {!showForm && (
                <Button
                  size="sm"
                  onClick={() => setFormOpen(true)}
                  startIcon={<Plug className="size-3.5" />}
                >
                  Connect a different POS
                </Button>
              )}
              {data.mode === "own" && <PosButtonsHelp />}
            </div>
          </div>

          {!data.panelConfigured && (
            <p className="flex items-start gap-2 rounded-lg bg-destructive/5 px-3 py-2 text-xs text-destructive">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              This server has no POS panel ID set, so connecting is not possible
              yet.
            </p>
          )}

          {showForm && (
            <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <h2 className="text-sm font-semibold text-foreground">
                {connected ? "Connect a different POS" : "Connect the POS"}
              </h2>
              <p className="mt-0.5 mb-4 text-xs text-muted-foreground">
                The key is tried with the POS first and saved only if the POS
                accepts it. It is stored scrambled and never shown again except
                its last four characters.
              </p>

              {error && (
                <p
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-lg bg-destructive/5 px-3 py-2 text-xs text-destructive"
                >
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  {error}
                </p>
              )}

              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-foreground">
                    POS panel license key{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <Input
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
                  <label className="mb-1 block text-sm font-medium text-foreground">
                    Name (optional)
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Main store POS"
                    maxLength={100}
                    disabled={busy}
                    className="bg-transparent"
                  />
                </div>

                <ReportWindowPicker
                  value={reportWindow}
                  onChange={setReportWindow}
                  disabled={busy}
                />
              </div>

              <div className="mt-5 flex justify-end gap-2">
                {connected && (
                  <Button
                    variant="ghost"
                    onClick={() => setFormOpen(false)}
                    disabled={busy}
                  >
                    Cancel
                  </Button>
                )}
                <Button
                  onClick={handleConnect}
                  loading={connecting}
                  loadingText="Connecting..."
                  disabled={busy || !data.panelConfigured}
                  startIcon={<Plug className="size-4" />}
                >
                  Connect
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** The store's name and place, so it is plain whose POS this is. */
function StoreHeader({ shopId }: { shopId: string }) {
  const { data: store } = useGetStoreQuery(shopId);

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Store className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 className="truncate text-lg font-semibold text-foreground">
          {store?.companyName ?? "Retailer"}
        </h2>
        <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
          {store?.dbaName && <span>DBA: {store.dbaName}</span>}
          {(store?.city || store?.state) && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" />
              {[store.city, store.state].filter(Boolean).join(", ")}
            </span>
          )}
          {store?.email && <span>{store.email}</span>}
        </p>
      </div>
    </div>
  );
}

const STEPS = [
  ["Pick a retailer", "Choose the store from the list below."],
  ["Enter its POS license key", "We test it with the POS before saving it."],
  [
    "Everything comes in",
    "Departments, then products, then the reports are saved in Retwho.",
  ],
];

/**
 * The super admin's POS Connect. First the list of retailers with who is
 * connected; open one to connect its POS and watch the departments, products
 * and reports come in. The chosen store is kept in the address (`?shop=`), so a
 * link to one store's POS can be shared.
 */
export default function RetailerPosPage() {
  const user = useCurrentAccess();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const shopId = search.get("shop") ?? "";

  const { data: options = [], isLoading } = useGetStoreOptionsQuery({
    businessType: "retailer",
    all: true,
  });

  const choose = (value: string) => {
    const next = new URLSearchParams(search.toString());

    if (value) next.set("shop", value);
    else next.delete("shop");

    router.replace(`${pathname}${next.size ? `?${next}` : ""}`);
  };

  return (
    <PermissionGuard
      user={user}
      permissions={[PERMISSIONS.RETAILER_LIST]}
      fallback={
        <div className="py-20 text-center text-sm text-muted-foreground">
          You do not have permission to manage retailer POS connections.
        </div>
      }
    >
      <div className="min-h-[calc(100dvh-93px)] rounded-lg border border-border bg-card p-3 text-card-foreground sm:p-5">
        {shopId ? (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Back to all retailers"
                  onClick={() => choose("")}
                >
                  <ArrowLeft className="size-4" />
                </Button>
                <StoreHeader shopId={shopId} />
              </div>
              <div className="w-full sm:w-64">
                <SearchSelect
                  options={options.map((option) => ({
                    value: option.value,
                    label: option.label,
                  }))}
                  value={shopId}
                  onValueChange={choose}
                  placeholder={
                    isLoading ? "Loading retailers…" : "Switch retailer"
                  }
                  searchPlaceholder="Search retailers"
                />
              </div>
            </div>

            <RetailerPos key={shopId} shopId={shopId} />
          </>
        ) : (
          <>
            <div className="mb-5">
              <h1 className="text-xl font-medium sm:text-2xl">Retailer POS</h1>
              <p className="text-sm text-muted-foreground">
                See which retailers are connected to a POS, and connect the ones
                that are not.
              </p>
            </div>

            <ol className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
              {STEPS.map(([title, text], index) => (
                <li
                  key={title}
                  className="flex items-start gap-3 rounded-xl bg-muted/50 p-3"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {title}
                    </p>
                    <p className="text-xs text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ol>

            <RetailerPosOverview onOpen={choose} />
          </>
        )}
      </div>
    </PermissionGuard>
  );
}
