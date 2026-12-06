"use client";
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import type { Send, Workspace } from "../listings/portal-types";
import { Icon } from "./shop-shell";
import { Feedback } from "../feedback/feedback";
type Preferences = {
  announcements: boolean;
  chat: boolean;
  appointments: boolean;
  reservations: boolean;
};
type Kind = "announcement" | "chat" | "appointments" | "reservations";
type Entry = {
  id: string;
  kind: Kind;
  title: string;
  occurred_at: string;
  target: string;
  read: boolean;
};
type Props = {
  data: Workspace;
  send: Send;
  open: (kind: Kind, id: string) => void;
};
const labels: Record<keyof Preferences, string> = {
  announcements: "Community announcements",
  chat: "Chat messages",
  appointments: "Appointments",
  reservations: "Reservations",
};
export function NotificationCenter(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Notifications {...props} />
    </QueryClientProvider>
  );
}
function Notifications({ data, send, open }: Props) {
  const [settings, setSettings] = useState(false),
    [unread, setUnread] = useState(false),
    [busy, setBusy] = useState(false);
  const query = useQuery<{ items: Entry[]; preferences: Preferences }>({
    queryKey: ["notifications", data.scope],
    refetchInterval: 15000,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/v1/notifications", {
        signal,
        cache: "no-store",
      });
      if (!response.ok) throw Error("Notifications could not be loaded.");
      return response.json();
    },
  });
  const items = query.data?.items.filter((n) => !unread || !n.read) ?? [];
  return (
    <section className="publishing">
      <div className="demoHeading">
        <h1>Notifications</h1>
        <button
          className="outlineAction"
          onClick={() => setSettings(!settings)}
          aria-expanded={settings}
        >
          <Icon name="settings" /> Preferences
        </button>
      </div>
      {settings && query.data && (
        <form
          className="publishForm"
          onSubmit={async (e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            setBusy(true);
            try {
              if (
                await send({
                  operation: "notification-settings",
                  communityId: data.scope,
                  ...Object.fromEntries(
                    Object.keys(labels).map((k) => [k, fields.get(k) === "on"]),
                  ),
                })
              ) {
                await query.refetch();
                setSettings(false);
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>In-app alerts</h2>
          {Object.entries(labels).map(([key, label]) => (
            <label className="dealCheck" key={key}>
              <input
                type="checkbox"
                name={key}
                defaultChecked={
                  query.data?.preferences[key as keyof Preferences]
                }
              />
              {label}
            </label>
          ))}
          <button disabled={busy}>Save preferences</button>
        </form>
      )}
      <div className="categoryStrip">
        <button aria-pressed={!unread} onClick={() => setUnread(false)}>
          All
        </button>
        <button aria-pressed={unread} onClick={() => setUnread(true)}>
          Unread
        </button>
      </div>
      <Feedback tone="warning">
        {query.isRefetchError && (
          <>
            Couldn’t refresh notifications. Showing the last loaded updates.{" "}
            <button onClick={() => query.refetch()}>Retry</button>
          </>
        )}
      </Feedback>
      {query.isPending ? (
        <p role="status">Loading notifications…</p>
      ) : query.isLoadingError ? (
        <Feedback>
          Notifications unavailable.{" "}
          <button onClick={() => query.refetch()}>Retry</button>
        </Feedback>
      ) : items.length ? (
        items.map((n) => (
          <div className="demoRow" key={n.id}>
            <Icon
              name={
                n.kind === "announcement"
                  ? "notifications"
                  : n.kind === "chat"
                    ? "message"
                    : n.kind === "appointments"
                      ? "calendar"
                      : "lock"
              }
            />
            <div>
              <strong>{n.title}</strong>
              <small>{new Date(n.occurred_at).toLocaleString("en-AE")}</small>
            </div>
            {!n.read && <span className="statusPill">New</span>}
            <button
              className="outlineAction"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  if (
                    n.read ||
                    (await send({
                      operation: "read-notification",
                      communityId: data.scope,
                      id: n.id,
                      kind: n.kind,
                    }))
                  ) {
                    void query.refetch();
                    open(n.kind, n.target);
                  }
                } finally {
                  setBusy(false);
                }
              }}
            >
              Open
            </button>
          </div>
        ))
      ) : (
        <p className="shopEmpty">
          {unread
            ? "No unread notifications."
            : "You have no notifications in this community."}
        </p>
      )}
    </section>
  );
}
