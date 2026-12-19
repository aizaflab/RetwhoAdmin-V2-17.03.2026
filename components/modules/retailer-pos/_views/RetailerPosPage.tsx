"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeft,
  Database,
  Info,
  KeyRound,
  MapPin,
  MousePointerClick,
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
    <nav
      aria-label="Parts of this page"
      className="flex flex-wrap gap-1 rounded-md border border-border/60 bg-muted/30 p-1"
    >
      {SECTIONS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => jump(id)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground hover:shadow-xs"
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
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Skeleton className="h-52 w-full rounded-lg xl:col-span-2" />
          <Skeleton className="h-52 w-full rounded-lg" />
        </div>
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-64 w-full rounded-lg" />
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
    <div className="space-y-6">
      {/* 1. The connection (with its actions) beside how far the setup is */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <PosConnectionCard shopId={shopId} data={data} />
        </div>
        <SetupJourney shopId={shopId} connection={data} />
      </div>

      <div className="space-y-3">
        <SectionNav />

        {!connected && (
          <p className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            Connect the POS first. The parts below fill in as soon as data
            starts coming from it.
          </p>
        )}
      </div>

      {/* 3. What is coming in from the POS */}
      <section className="space-y-3">
        <SectionHeader
          id="pos-incoming"
          icon={ArrowDownToLine}
          title="Data coming in"
        />
        <PosSyncSteps shopId={shopId} />
        <PushProgress push={stored?.push} />
      </section>

      {/* 4. What Retwho has saved */}
      <section className="space-y-3">
        <SectionHeader
          id="pos-saved"
          icon={Database}
          title="What is saved in Retwho"
        />
        <SavedInRetwho stored={stored} />
        <SetAsideRecords run={runs?.[0]} />
      </section>

      {/* 5. How changes move, and the POS protection */}
      <section className="space-y-3">
        <SectionHeader
          id="pos-rules"
          icon={ShieldCheck}
          title="Changes & safety"
        />
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <SyncDeskStore shopId={shopId} />
          <PosWritePolicy shopId={shopId} />
        </div>
      </section>

      {/* 6. The one repair tool */}
      <section className="space-y-3">
        <SectionHeader id="pos-fix" icon={RotateCcw} title="Fix a day" />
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
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border/60 bg-muted/30 text-muted-foreground">
        <Store className="size-4.5" />
      </span>
      <div className="min-w-0">
        <h1 className="truncate text-lg leading-tight font-semibold text-foreground">
          {store?.companyName ?? "Retailer"}
        </h1>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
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

/** How connecting works, shown as a small flow beside the page title. */
const STEPS: {
  title: string;
  text: string;
  icon: LucideIcon;
}[] = [
  {
    title: "Pick a retailer",
    text: "Choose the store from the list below.",
    icon: MousePointerClick,
  },
  {
    title: "Add license key",
    text: "We test it with the POS before saving it.",
    icon: KeyRound,
  },
  {
    title: "Data comes in",
    text: "Departments, then products, then the reports are saved in Retwho.",
    icon: ArrowDownToLine,
  },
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
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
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
            <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="text-xl font-medium sm:text-2xl">
                  Retailer POS
                </h1>
                <p className="text-sm text-muted-foreground">
                  See which retailers are connected to a POS, and connect the
                  ones that are not.
                </p>
              </div>

              {/* How connecting works: one compact row, steps joined by dashes */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <ol
                  aria-label="How to connect a POS"
                  className="flex flex-wrap items-center gap-2"
                >
                  {STEPS.map(({ title, text, icon: Icon }, index) => (
                    <li
                      key={title}
                      title={text}
                      className="flex items-center gap-2"
                    >
                      {index > 0 && (
                        <span
                          aria-hidden
                          className="w-5 border-t border-dashed border-muted-foreground/40"
                        />
                      )}
                      <span className="flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/30 py-1 pr-2.5 pl-1">
                        <span className="flex size-5 items-center justify-center rounded-sm bg-foreground/45 text-background">
                          <Icon className="size-3" />
                        </span>
                        <span className="text-xs font-medium text-foreground">
                          {title}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <RetailerPosOverview onOpen={choose} />
          </>
        )}
      </div>
    </PermissionGuard>
  );
}
