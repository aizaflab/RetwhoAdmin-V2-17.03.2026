"use client";

import { Radio } from "lucide-react";

import { cn } from "@/lib/utils";

import type {
  PushCall,
  PushSession,
  PushStatus,
} from "../_types/retailer-pos.types";

const num = (value: number) => value.toLocaleString("en-US");

/** A length of time in plain words. */
const span = (seconds: number) => {
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`;

  return `${(seconds / 3600).toFixed(1)} h`;
};

/** Seconds since an ISO time. */
const secondsSince = (iso: string) => (Date.now() - Date.parse(iso)) / 1000;

const took = (ms: number) =>
  ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;

type Group = "departments" | "products" | "periods" | "reports";

const groupOf = (call: string): Group => {
  if (call.includes("/departments/")) return "departments";
  if (call.includes("/products/")) return "products";
  if (call.includes("/reports")) return "reports";

  return "periods";
};

/**
 * How fast Retwho saves each kind, from the calls it answered with 200:
 * items saved per second, and the time of an average call.
 */
function speedOf(calls: PushCall[]) {
  const out: Partial<
    Record<
      Group,
      { calls: number; items: number; ms: number; perSecond: number }
    >
  > = {};

  for (const call of calls) {
    if (call.status !== 200 || call.items < 1) continue;

    const group = groupOf(call.call);
    const row = (out[group] ??= { calls: 0, items: 0, ms: 0, perSecond: 0 });

    row.calls += 1;
    row.items += call.items;
    row.ms += call.ms;
  }
  for (const row of Object.values(out)) {
    row.perSecond = row.ms > 0 ? (row.items / row.ms) * 1000 : 0;
  }

  return out;
}

type Speed = ReturnType<typeof speedOf>;

/** True when the connector called in the last two minutes. */
export const calledRecently = (iso: string | null | undefined) =>
  !!iso && Date.now() - Date.parse(iso) < 2 * 60 * 1000;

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

/**
 * "About how long is left", said two ways: what the connector's own pace so far
 * gives (reading the POS), and how long Retwho needs to save the rest at the
 * speed it has been saving. Both are estimates.
 */
function Estimate({
  session,
  row,
  speed,
}: {
  session: PushSession;
  row: (typeof ROWS)[number];
  speed: Speed;
}) {
  if (session.status !== "running") return null;

  const plan = session.plan[row.key];
  const read = session.done[row.key];
  const handled =
    row.saved(session) +
    row.held(session) +
    row.ignored(session) +
    row.refused(session);
  const elapsed = secondsSince(session.startedAt);
  const parts: string[] = [];

  if (plan > read && read > 0 && elapsed > 5) {
    parts.push(
      `connector: about ${span(((plan - read) / read) * elapsed)} left to read`,
    );
  }

  const perSecond = speed[row.key]?.perSecond ?? 0;

  if (plan > handled && perSecond > 0) {
    parts.push(
      `Retwho: about ${span((plan - handled) / perSecond)} left to save`,
    );
  }

  if (parts.length === 0) return null;

  return (
    <p className="mt-1 text-[11px] text-muted-foreground">
      {parts.join(" · ")} (an estimate)
    </p>
  );
}

function Session({ session, speed }: { session: PushSession; speed: Speed }) {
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
                <Estimate session={session} row={row} speed={speed} />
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

const TOTAL_ROWS = [
  {
    label: "Departments",
    saved: ["departmentsCreated", "departmentsUpdated", "departmentsUnchanged"],
    held: "departmentsHeld",
    ignored: "departmentsIgnored",
    refused: "departmentsRefused",
  },
  {
    label: "Products",
    saved: ["productsCreated", "productsUpdated", "productsUnchanged"],
    held: "productsHeld",
    ignored: "productsIgnored",
    refused: "productsRefused",
  },
  {
    label: "Days / shifts",
    saved: ["periodsAdded", "periodsAlreadyKnown"],
    held: "",
    ignored: "",
    refused: "",
  },
  {
    label: "Reports",
    saved: ["reportsStored", "reportsAlreadyStored", "reportsUnavailable"],
    held: "",
    ignored: "",
    refused: "reportsRefused",
  },
];

/**
 * Everything the connector has sent so far, whether or not it opened a session:
 * how much is saved in Retwho, how much waits for review, how much was dropped
 * because SyncDesk is off, how much was refused. This is where "the connector
 * said success but nothing is in Retwho" shows up.
 */
function Totals({ push }: { push: PushStatus }) {
  const counts = push.totals?.counts ?? {};
  const n = (...keys: string[]) =>
    keys.reduce((sum, key) => sum + (key ? (counts[key] ?? 0) : 0), 0);
  const rows = TOTAL_ROWS.map((row) => ({
    label: row.label,
    saved: n(...row.saved),
    held: n(row.held),
    ignored: n(row.ignored),
    refused: n(row.refused),
  })).filter((r) => r.saved + r.held + r.ignored + r.refused > 0);

  if (rows.length === 0) return null;

  const held = rows.reduce((sum, r) => sum + r.held, 0);
  const ignored = rows.reduce((sum, r) => sum + r.ignored, 0);

  return (
    <div className="rounded-md border border-border/60 bg-muted/30 p-3">
      <p className="text-xs font-medium text-foreground">
        Received from the connector so far
        {push.totals?.since ? (
          <span className="font-normal text-muted-foreground">
            {" "}
            (since {new Date(push.totals.since).toLocaleDateString("en-US")})
          </span>
        ) : null}
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => (
          <div
            key={r.label}
            className="rounded-md border border-border/60 bg-card px-3 py-2"
          >
            <p className="text-[11px] text-muted-foreground">{r.label}</p>
            <p className="text-lg font-semibold tabular-nums text-foreground">
              {num(r.saved)}
              <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                saved
              </span>
            </p>
            {r.held > 0 && (
              <p className="text-[11px] text-warning-foreground">
                {num(r.held)} waiting for review
              </p>
            )}
            {r.ignored > 0 && (
              <p className="text-[11px] text-muted-foreground">
                {num(r.ignored)} ignored (SyncDesk off)
              </p>
            )}
            {r.refused > 0 && (
              <p className="text-[11px] text-destructive">
                {num(r.refused)} refused
              </p>
            )}
          </div>
        ))}
      </div>
      {held > 0 && (
        <p className="mt-2 text-[11px] text-warning-foreground">
          {num(held)} are not in Retwho yet: SyncDesk is on Review for this
          store, so they wait in the retailer&apos;s SyncDesk list. Set the
          store to Auto to save them.
        </p>
      )}
      {ignored > 0 && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          {num(ignored)} were dropped: SyncDesk is Off for this store, so the
          connector got a success answer but nothing was saved. Set the store to
          Auto and send again.
        </p>
      )}
    </div>
  );
}

const CALL_MEANING = (status: number) => {
  if (status === 200) return { label: "Saved", tone: "text-success" };
  if (status === 202) {
    return { label: "Accepted, saving", tone: "text-primary" };
  }
  if (status === 429) {
    return { label: "Busy, send again", tone: "text-warning-foreground" };
  }

  return { label: `Refused (${status})`, tone: "text-destructive" };
};

const CALL_NAMES: Record<Group, string> = {
  departments: "departments",
  products: "products",
  periods: "days / shifts",
  reports: "reports",
};

/** How fast Retwho saves, and the connector's latest calls. */
function Calls({ calls, speed }: { calls: PushCall[]; speed: Speed }) {
  if (calls.length === 0) return null;

  const speeds = (Object.keys(speed) as Group[]).filter(
    (group) => (speed[group]?.calls ?? 0) > 0,
  );

  return (
    <div className="rounded-md border border-border/60 bg-muted/30 p-3">
      <p className="text-xs font-medium text-foreground">
        Latest calls from the connector
      </p>

      {speeds.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {speeds.map((group) => {
            const row = speed[group];

            if (!row) return null;

            return (
              <span
                key={group}
                className="rounded-sm border border-border/60 bg-card px-2 py-0.5 text-[11px] text-muted-foreground"
              >
                <span className="font-medium text-foreground">
                  {CALL_NAMES[group]}
                </span>
                : {took(Math.round(row.ms / row.calls))} a call, about{" "}
                {row.perSecond >= 10
                  ? num(Math.round(row.perSecond))
                  : row.perSecond.toFixed(1)}{" "}
                saved per second
              </span>
            );
          })}
        </div>
      )}

      <ul className="mt-2 divide-y divide-border/60 rounded-md border border-border/60 bg-card">
        {calls.slice(0, 10).map((c, i) => {
          const meaning = CALL_MEANING(c.status);

          return (
            <li
              key={`${c.at}-${i}`}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-3 py-1.5 text-[11px]"
            >
              <span className="font-mono text-foreground">{c.call}</span>
              <span className="text-muted-foreground">
                {num(c.items)} {c.items === 1 ? "item" : "items"} · {took(c.ms)}{" "}
                · {ago(c.at)}
              </span>
              <span className={cn("font-medium", meaning.tone)}>
                {meaning.label}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-1.5 text-[11px] text-muted-foreground">
        &quot;Saved&quot; means Retwho answered 200. Whether it was saved, kept
        for review or ignored is in the numbers above.
      </p>
    </div>
  );
}

/**
 * The connector pushing its data into Retwho: whether it is there, the work it
 * has under way (what it has read from the POS next to what Retwho has saved),
 * what was refused, and the latest pieces of work. Only the admin sees this.
 */
export default function PushProgress({ push }: { push?: PushStatus }) {
  if (
    !push ||
    (!push.pushing &&
      push.sessions.length === 0 &&
      (push.calls?.length ?? 0) === 0)
  ) {
    return null;
  }

  const calls = push.calls ?? [];
  const speed = speedOf(calls);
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
          <Session session={current} speed={speed} />
        ) : (
          <p className="rounded-md border border-dashed border-border px-3 py-3 text-center text-xs text-muted-foreground">
            {calls.length > 0
              ? "No session is open. The connector sends without telling its plan, so there is no progress bar, but what it sends is counted below."
              : "No work under way right now."}
          </p>
        )}

        <Totals push={push} />
        <Calls calls={calls} speed={speed} />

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
