"use client";

import { Radio } from "lucide-react";

import { cn } from "@/lib/utils";

import type { PushSession, PushStatus } from "../_types/retailer-pos.types";

const num = (value: number) => value.toLocaleString("en-US");

const ago = (iso: string | null | undefined) => {
  if (!iso) return "never";

  const seconds = Math.max(
    0,
    Math.round((Date.now() - Date.parse(iso)) / 1000),
  );

  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} h ago`;

  return `${Math.round(seconds / 86400)} d ago`;
};

const KIND: Record<string, string> = {
  backfill: "History",
  catalog: "Catalog",
  close: "Day close",
  resync: "Re-read",
};

const STATUS: Record<PushSession["status"], { label: string; tone: string }> = {
  running: { label: "Running", tone: "bg-primary/10 text-primary" },
  done: { label: "Done", tone: "bg-success/10 text-success" },
  failed: { label: "Failed", tone: "bg-destructive/10 text-destructive" },
  cancelled: { label: "Replaced", tone: "bg-muted text-muted-foreground" },
  offline: {
    label: "Connector offline",
    tone: "bg-warning/15 text-warning-foreground",
  },
};

const c = (session: PushSession, ...keys: string[]) =>
  keys.reduce((sum, key) => sum + (session.counts[key] ?? 0), 0);

// What Retwho has saved of each kind, and what it refused.
const ROWS = [
  {
    key: "departments" as const,
    label: "Departments",
    saved: (s: PushSession) =>
      c(s, "departmentsCreated", "departmentsUpdated", "departmentsUnchanged"),
    refused: (s: PushSession) => c(s, "departmentsRefused"),
    held: (s: PushSession) => c(s, "departmentsHeld"),
    ignored: (s: PushSession) => c(s, "departmentsIgnored"),
  },
  {
    key: "products" as const,
    label: "Products",
    saved: (s: PushSession) =>
      c(s, "productsCreated", "productsUpdated", "productsUnchanged"),
    refused: (s: PushSession) => c(s, "productsRefused"),
    held: (s: PushSession) => c(s, "productsHeld"),
    ignored: (s: PushSession) => c(s, "productsIgnored"),
  },
  {
    key: "periods" as const,
    label: "Days / shifts",
    saved: (s: PushSession) => c(s, "periodsAdded", "periodsAlreadyKnown"),
    refused: () => 0,
    held: () => 0,
    ignored: () => 0,
  },
  {
    key: "reports" as const,
    label: "Reports",
    saved: (s: PushSession) =>
      c(s, "reportsStored", "reportsAlreadyStored", "reportsUnavailable"),
    refused: (s: PushSession) => c(s, "reportsRefused"),
    held: () => 0,
    ignored: () => 0,
  },
];

function Bar({
  label,
  value,
  total,
  tone,
}: {
  label: string;
  value: number;
  total: number;
  tone: "primary" | "success";
}) {
  const percent =
    total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;

  return (
    <div>
      <div className="mb-0.5 flex justify-between text-[11px] text-muted-foreground">
        <span>{label}</span>
        <span className="font-mono tabular-nums">
          {total > 0 ? `${num(value)} / ${num(total)}` : num(value)}
        </span>
      </div>
      <div
        className="h-1 overflow-hidden rounded-full bg-border/60"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500",
            tone === "primary" ? "bg-primary" : "bg-success",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function Session({ session }: { session: PushSession }) {
  const status = STATUS[session.status];
  const rows = ROWS.filter(
    (row) =>
      session.plan[row.key] > 0 ||
      session.done[row.key] > 0 ||
      row.saved(session) > 0 ||
      row.refused(session) > 0 ||
      row.held(session) > 0 ||
      row.ignored(session) > 0,
  );

  return (
    <div className="rounded-md border border-border/60 bg-muted/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">
            {session.kind ? KIND[session.kind] : "Work"}
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-medium",
              status.tone,
            )}
          >
            {status.label}
          </span>
        </div>
        <span className="text-[11px] text-muted-foreground">
          started {ago(session.startedAt)}
          {session.status === "running" || session.status === "offline"
            ? `, last word ${ago(session.lastSeenAt)}`
            : ""}
        </span>
      </div>

      {session.step && (
        <p className="mt-1 text-xs text-muted-foreground">{session.step}</p>
      )}

      {rows.length > 0 && (
        <div className="mt-3 space-y-3">
          {rows.map((row) => {
            const refused = row.refused(session);
            // SyncDesk: in "review" the POS data waits for the retailer, in
            // "off" it is acknowledged and dropped. Neither is "saved".
            const held = row.held(session);
            const ignored = row.ignored(session);

            return (
              <div key={row.key}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    {row.label}
                  </span>
                  <span className="flex flex-wrap items-center justify-end gap-x-3 text-[11px] font-medium">
                    {held > 0 && (
                      <span className="text-warning-foreground">
                        {num(held)} waiting for review
                      </span>
                    )}
                    {ignored > 0 && (
                      <span className="text-muted-foreground">
                        {num(ignored)} ignored (SyncDesk off)
                      </span>
                    )}
                    {refused > 0 && (
                      <span className="text-destructive">
                        {num(refused)} refused
                      </span>
                    )}
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Bar
                    label="Read from the POS"
                    value={session.done[row.key]}
                    total={session.plan[row.key]}
                    tone="primary"
                  />
                  <Bar
                    label="Saved in Retwho"
                    value={row.saved(session)}
                    total={session.plan[row.key]}
                    tone="success"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {session.error && (
        <p className="mt-2 text-xs text-destructive">{session.error}</p>
      )}
    </div>
  );
}

/**
 * The connector pushing its data into Retwho: whether it is there, the work it
 * has under way (what it has read from the POS next to what Retwho has saved),
 * what was refused, and the latest pieces of work. Only the admin sees this.
 */
export default function PushProgress({ push }: { push?: PushStatus }) {
  if (!push || (!push.pushing && push.sessions.length === 0)) return null;

  const current = push.openSession;
  const past = push.sessions.filter((s) => s.sessionId !== current?.sessionId);
  const showErrors = (current ?? push.sessions[0])?.recentErrors ?? [];

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Radio className="size-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">
              Connector pushing data
            </h3>
            <p className="text-xs text-muted-foreground">
              The connector reads the POS and sends it here.
            </p>
          </div>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
            push.connector.online
              ? "bg-success/10 text-success"
              : "bg-muted text-muted-foreground",
          )}
        >
          <span
            className={cn(
              "size-2 rounded-full",
              push.connector.online ? "bg-success" : "bg-muted-foreground",
            )}
          />
          {push.connector.online ? "Online" : "Offline"}, last seen{" "}
          {ago(push.connector.lastSeenAt)}
          {push.connector.version ? `, v${push.connector.version}` : ""}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {current ? (
          <Session session={current} />
        ) : (
          <p className="rounded-md border border-dashed border-border px-3 py-3 text-center text-xs text-muted-foreground">
            No work under way right now.
          </p>
        )}

        {showErrors.length > 0 && (
          <div className="rounded-md border border-destructive/20 border-l-2 border-l-destructive bg-destructive/5 p-3">
            <p className="text-xs font-medium text-destructive">
              Refused ({showErrors.length} latest)
            </p>
            <ul className="mt-1 space-y-0.5">
              {[...showErrors]
                .reverse()
                .slice(0, 5)
                .map((e, i) => (
                  <li
                    key={`${e.at}-${i}`}
                    className="text-[11px] text-foreground"
                  >
                    <span className="font-mono">{e.what}</span>: {e.error}
                  </li>
                ))}
            </ul>
          </div>
        )}

        {past.length > 0 && (
          <div>
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">
              Earlier
            </p>
            <ul className="divide-y divide-border/60 rounded-md border border-border/60">
              {past.slice(0, 5).map((s) => (
                <li
                  key={s.sessionId}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs"
                >
                  <span className="text-foreground">
                    {s.kind ? KIND[s.kind] : "Work"}{" "}
                    <span className="text-muted-foreground">
                      {ago(s.startedAt)}
                    </span>
                  </span>
                  <span className="text-muted-foreground">
                    {num(c(s, "reportsStored", "reportsAlreadyStored"))}{" "}
                    reports,{" "}
                    {num(
                      c(
                        s,
                        "productsCreated",
                        "productsUpdated",
                        "productsUnchanged",
                      ),
                    )}{" "}
                    products
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-medium",
                      STATUS[s.status].tone,
                    )}
                  >
                    {STATUS[s.status].label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <p className="mt-3 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
        Sessions are kept for 90 days.
      </p>
    </div>
  );
}
