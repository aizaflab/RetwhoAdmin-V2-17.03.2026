"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  FileText,
  Mail,
  MapPin,
  Phone,
  Store as StoreIcon,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button/Button";
import { Drawer } from "@/components/ui/drawer/Drawer";
import { Skeleton } from "@/components/ui/skeleton/Skeleton";
import { useGetStoreQuery } from "@/featured/store/storeApiSlice";

import {
  fmtMoney,
  formatDate,
  storeDisplayStatus,
} from "../_data/store-options";
import type { Store, StoreAsset } from "../_types/store.types";

interface StoreViewDrawerProps {
  storeId: string | null;
  onClose: () => void;
  onEdit: (store: Store) => void;
  onToggleSuspend: (store: Store) => void;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/30 p-3">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="text-sm wrap-break-word text-foreground">{value}</span>
    </div>
  );
}

function Docs({ docs }: { docs?: StoreAsset[] }) {
  if (!docs?.length) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1.5">
      {docs.map((doc, i) => (
        <a
          key={doc.publicId}
          href={doc.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[11px] text-primary hover:bg-primary/5"
        >
          <FileText className="size-3" /> Document {i + 1}
        </a>
      ))}
    </div>
  );
}

/** One store in full: identity, owner, activity, licences and its Retwho status. */
export default function StoreViewDrawer({
  storeId,
  onClose,
  onEdit,
  onToggleSuspend,
}: StoreViewDrawerProps) {
  // Held after close so the content stays while the drawer slides out.
  const [lastId, setLastId] = useState(storeId);
  if (storeId && storeId !== lastId) setLastId(storeId);
  const shownId = storeId ?? lastId;

  const { data, isLoading } = useGetStoreQuery(shownId!, { skip: !shownId });
  const store = data as Store | undefined;

  return (
    <Drawer
      open={!!storeId}
      onClose={onClose}
      size="xl"
      title="Store Details"
      description={store ? `Joined ${formatDate(store.createdAt)}` : undefined}
      footer={
        store && (
          <div className="flex justify-end gap-3">
            <Button
              variant={
                store.adminStatus === "suspended" ? "success" : "outline"
              }
              onClick={() => onToggleSuspend(store)}
            >
              {store.adminStatus === "suspended" ? "Re-activate" : "Suspend"}
            </Button>
            <Button onClick={() => onEdit(store)}>Edit Store</Button>
          </div>
        )
      }
    >
      {isLoading || !store ? (
        <div className="space-y-4">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Identity */}
          <div className="flex items-center gap-4 rounded-xl border border-border bg-linear-to-r from-primary/5 to-transparent p-4">
            {store.image?.url ? (
              <Image
                src={store.image.url}
                alt={store.companyName}
                width={56}
                height={56}
                className="size-14 shrink-0 rounded-xl object-cover ring-2 ring-primary/20"
                unoptimized
              />
            ) : (
              <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-2 ring-primary/20">
                <StoreIcon className="size-6 text-primary" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold text-foreground">
                {store.companyName}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                DBA {store.dbaName} ·{" "}
                <span className="capitalize">{store.businessType}</span>
              </p>
            </div>
            {(() => {
              const display = storeDisplayStatus(store);
              return (
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${display.className}`}
                >
                  {display.label}
                </span>
              );
            })()}
          </div>

          {store.adminStatus === "suspended" && (
            <div className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
              <div>
                <p className="font-medium text-foreground">
                  Suspended by Retwho
                </p>
                <p className="text-muted-foreground">
                  {store.adminStatusReason || "No reason recorded."}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDate(store.adminStatusChangedAt)}
                  {store.adminStatusChangedBy?.name
                    ? ` · by ${store.adminStatusChangedBy.name}`
                    : ""}
                </p>
              </div>
            </div>
          )}

          {/* Activity */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Products", value: store.productCount },
              { label: "Orders", value: store.orderCount },
              { label: "Order value", value: fmtMoney(store.orderValue) },
              {
                label: "Staff · Partners",
                value: `${store.staffCount} · ${store.partnerCount}`,
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-border p-3"
              >
                <p className="text-xs text-muted-foreground">{card.label}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          {/* Contact & owner */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Row
              label="Contact"
              value={
                <span className="flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="size-3.5 text-muted-foreground" />{" "}
                    {store.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="size-3.5 text-muted-foreground" />{" "}
                    {store.phoneNumber || "—"}
                  </span>
                </span>
              }
            />
            <Row
              label="Owner"
              value={
                store.owner ? (
                  <span className="flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="size-3.5 text-muted-foreground" />{" "}
                      {store.owner.name}
                    </span>
                    <span className="text-muted-foreground">
                      {store.owner.email}
                    </span>
                  </span>
                ) : (
                  "—"
                )
              }
            />
            <div className="sm:col-span-2">
              <Row
                label="Address"
                value={
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-muted-foreground" />
                    {store.address ||
                      [
                        store.streetAddress,
                        store.city,
                        store.state,
                        store.zipCode,
                      ]
                        .filter(Boolean)
                        .join(", ") ||
                      "—"}
                  </span>
                }
              />
            </div>
          </div>

          {/* Identification */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Row label="FEIN" value={store.fein || "—"} />
            <Row label="Resale number" value={store.resaleNumber || "—"} />
            <Row
              label="Tobacco licence"
              value={
                <>
                  {store.tobaccoLicense || "—"}
                  <Docs docs={store.tobaccoLicenseDocs} />
                </>
              }
            />
            <Row
              label="Food licence"
              value={
                <>
                  {store.foodLicense || "—"}
                  <Docs docs={store.foodLicenseDocs} />
                </>
              }
            />
            <Row label="Last order" value={formatDate(store.lastOrderAt)} />
            <Row label="Last updated" value={formatDate(store.updatedAt)} />
          </div>
        </div>
      )}
    </Drawer>
  );
}
