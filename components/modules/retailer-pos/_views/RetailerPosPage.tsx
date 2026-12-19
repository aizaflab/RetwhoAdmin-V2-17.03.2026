"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeft,
  Database,
  Info,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Store,
  type LucideIcon,
} from "lucide-react";

import {
  PermissionGuard,
  useCurrentAccess,
} from "@/components/modules/access-control";
import { PERMISSIONS } from "@/components/modules/access-control/_config/permission";
import { Button } from "@/components/ui/button/Button";
import { SearchSelect } from "@/components/ui/select/SearchSelect";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import {
  useGetRetailerPosQuery,
  useGetRetailerPosReportsQuery,
  useGetRetailerPosRunsQuery,
  useGetRetailerPosStoredQuery,
} from "@/featured/retailer-pos/retailerPosApiSlice";
import {
  useGetStoreOptionsQuery,
  useGetStoreQuery,
} from "@/featured/store/storeApiSlice";

import PosConnectionCard from "../_components/PosConnectionCard";
import PosSyncSteps from "../_components/PosSyncSteps";
import PosWritePolicy from "../_components/PosWritePolicy";
import RetailerPosOverview from "../_components/RetailerPosOverview";
import PushProgress, { calledRecently } from "../_components/PushProgress";
import RetakeDay from "../_components/RetakeDay";
import SavedInRetwho from "../_components/SavedInRetwho";
import SectionHeader from "../_components/SectionHeader";
import SetAsideRecords from "../_components/SetAsideRecords";
import SetupJourney from "../_components/SetupJourney";
import SyncDeskStore from "../_components/SyncDeskStore";

/** The parts of a store's POS page, in the order they are shown. */
const SECTIONS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "pos-incoming", label: "Coming in", icon: ArrowDownToLine },
  { id: "pos-saved", label: "Saved in Retwho", icon: Database },
  { id: "pos-rules", label: "Changes & safety", icon: ShieldCheck },
  { id: "pos-fix", label: "Fix a day", icon: RotateCcw },
];

/** Quick links under the progress row: tap one to jump to that part. */
function SectionNav() {
  const jump = (id: string) =>
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <nav aria-label="Parts of this page" className="flex flex-wrap gap-2">
      {SECTIONS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => jump(id)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
        >
          <Icon className="size-3.5" />
          {label}
        </button>
      ))}
    </nav>
  );
}

/**
 * Everything for one retailer, top to bottom: is the POS connected (with the
 * Connect button right there), how far the setup is, then what comes in, what is
 * saved, how changes move, and the one repair tool.
 */
function RetailerPos({ shopId }: { shopId: string }) {
  const { data, isLoading, isError, refetch } = useGetRetailerPosQuery(shopId);
  const { data: report } = useGetRetailerPosReportsQuery(shopId);
  const { data: runs } = useGetRetailerPosRunsQuery(shopId);
  // Looked at again while the reports are being read, and once more when they
  // finish, so the saved counts never stay behind the progress above
  const { data: stored, refetch: refetchStored } = useGetRetailerPosStoredQuery(
    shopId,
    {
      // Also while the connector has work under way: its progress is shown
      pollingInterval: report?.status === "running" ? 3000 : 0,
    },
  );
  // The connector is working: a session is open, or it called in the last
  // two minutes (it may send without opening a session)
  const pushRunning =
    stored?.push?.openSession?.status === "running" ||
    calledRecently(stored?.push?.calls?.[0]?.at);

  // While the connector has work under way, its progress is looked at again
  useEffect(() => {
    if (!pushRunning) return;

    const timer = setInterval(() => void refetchStored(), 3000);

    return () => clearInterval(timer);
  }, [pushRunning, refetchStored]);

  useEffect(() => {
    if (report?.status === "done") refetchStored();
  }, [report?.status, report?.finishedAt, refetchStored]);

  if (isLoading) {
    return (
      <div aria-busy="true" className="space-y-4">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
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

  const connected = data.mode === "own" && data.connected;

  return (
    <div className="space-y-5">
      {/* 1. The connection, with the Connect button at the top */}
      <PosConnectionCard shopId={shopId} data={data} />

      {/* 2. How far the setup is */}
      <SetupJourney shopId={shopId} connection={data} />

      <SectionNav />

      {!connected && (
        <p className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" />
          Connect the POS first. The parts below fill in as soon as data starts
          coming from it.
        </p>
      )}

      {/* 3. What is coming in from the POS */}
      <section className="space-y-4 pt-3">
        <SectionHeader
          id="pos-incoming"
          icon={ArrowDownToLine}
          title="Data coming in"
          text="Departments, then products, then the reports are read from the POS. You can start a read again here. The POS is only read, never changed."
        />
        <PosSyncSteps shopId={shopId} />
        <PushProgress push={stored?.push} />
      </section>

      {/* 4. What Retwho has saved */}
      <section className="space-y-4 pt-3">
        <SectionHeader
          id="pos-saved"
          icon={Database}
          title="What is saved in Retwho"
          text="The days, sales and figures Retwho now holds for this store. Records that could not be saved are set aside and listed here."
        />
        <SavedInRetwho stored={stored} />
        <SetAsideRecords run={runs?.[0]} />
      </section>

      {/* 5. How changes move, and the POS protection */}
      <section className="space-y-4 pt-3">
        <SectionHeader
          id="pos-rules"
          icon={ShieldCheck}
          title="Changes & safety"
          text="Choose how a change made at the POS reaches Retwho, and see whether Retwho may change anything at the POS."
        />
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <SyncDeskStore shopId={shopId} />
          <PosWritePolicy shopId={shopId} />
        </div>
      </section>

      {/* 6. The one repair tool */}
      <section className="space-y-4 pt-3">
        <SectionHeader
          id="pos-fix"
          icon={RotateCcw}
          title="Fix a day"
          text="Only needed when a stored day looks wrong. Retwho drops its own copy of that day and the connector sends it again."
        />
        <RetakeDay shopId={shopId} />
      </section>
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
        <h1 className="truncate text-lg font-semibold text-foreground">
          {store?.companyName ?? "Retailer"}
        </h1>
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
