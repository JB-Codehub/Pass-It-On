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
import {
  deviceCommand,
  notificationKinds,
  subscribePush,
  supportedPush,
  type Feed,
  type Entry,
  type Kind,
} from "./notification-feed";

type Props = {
  data: Workspace;
  send: Send;
  open: (kind: Kind, id: string) => void;
};
const labels = {
  announcements: "Community announcements",
  chat: "Chat messages",
  appointments: "Appointments",
  reservations: "Reservations",
};
const tabs = ["all", "read", "unread"] as const;

export function NotificationCenter(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Notifications {...props} />
    </QueryClientProvider>
  );
}

function Notifications({ data, send, open }: Props) {
  const [settings, setSettings] = useState(false);
  const [tab, setTab] = useState<(typeof tabs)[number]>("all");
  const [kind, setKind] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [cursor, setCursor] = useState<{ time: string; id: string }>();
  const [busy, setBusy] = useState(false);
  const query = useQuery<Feed>({
    queryKey: ["notifications", data.scope, tab, kind, cursor],
    refetchInterval: 5000,
    retry: false,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ community: data.scope ?? "", tab });
      if (kind) params.set("kind", kind);
      if (cursor) {
        params.set("before", cursor.time);
        params.set("beforeId", cursor.id);
      }
      const res = await fetch("/api/v1/notifications?" + params, {
        signal,
        cache: "no-store",
      });
      if (!res.ok) throw Error("Notifications could not be loaded.");
      return res.json();
    },
  });
  const items = query.data?.items ?? [];
  const last = items.at(-1);
  async function mutate(
    action: "read" | "unread" | "read-all" | "delete",
    entry?: Entry,
    navigate = false,
  ) {
    setBusy(true);
    try {
      if (
        (navigate && entry?.read) ||
        (await send({
          operation: "notification-state",
          communityId: data.scope,
          action,
          id: entry?.id,
        }))
      ) {
        void query.refetch();
        window.dispatchEvent(new Event("pio:notifications"));
        if (navigate && entry) open(entry.kind, entry.target);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="publishing notificationsPanel">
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
        <div>
          <form
            className="publishForm"
            onSubmit={async (event) => {
              event.preventDefault();
              const fields = new FormData(event.currentTarget);
              setBusy(true);
              try {
                if (
                  await send({
                    operation: "notification-settings",
                    communityId: data.scope,
                    ...Object.fromEntries(
                      Object.keys(labels).map((key) => [
                        key,
                        fields.get(key) === "on",
                      ]),
                    ),
                  })
                ) {
                  void query.refetch();
                  window.dispatchEvent(new Event("pio:notifications"));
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
                    query.data?.preferences[key as keyof typeof labels]
                  }
                />
                {label}
              </label>
            ))}
            <button disabled={busy}>Save preferences</button>
          </form>
          <PushSettings
            data={data}
            feed={query.data}
            onChange={() => void query.refetch()}
          />
        </div>
      )}
      <div className="notificationFilters">
        <div className="categoryStrip" aria-label="Notification status">
          {tabs.map((value) => (
            <button
              key={value}
              aria-pressed={tab === value}
              onClick={() => {
                setTab(value);
                setCursor(undefined);
              }}
            >
              {value[0].toUpperCase() + value.slice(1)}
            </button>
          ))}
        </div>
        <input
          className="categorySearch"
          type="search"
          aria-label="Search notification categories"
          placeholder="Search categories…"
          value={categorySearch}
          onChange={(event) => setCategorySearch(event.target.value)}
        />
        <label>
          Category{" "}
          <select
            value={kind}
            onChange={(event) => {
              setKind(event.target.value);
              setCursor(undefined);
            }}
          >
            <option value="">All categories</option>
            {Object.entries(notificationKinds).filter(([value, label]) =>
              value === kind || label.toLowerCase().includes(categorySearch.trim().toLowerCase()),
            ).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          className="outlineAction"
          disabled={busy || !query.data?.unread}
          onClick={() => void mutate("read-all")}
        >
          Mark all as read
        </button>
      </div>
      {(query.isRefetchError || query.isLoadingError) && (
        <Feedback tone="warning">
          {query.isRefetchError
            ? "Couldn’t refresh notifications. Showing the last loaded updates."
            : "Notifications unavailable."}{" "}
          <button onClick={() => query.refetch()}>Retry</button>
        </Feedback>
      )}
      {query.isPending && <p role="status">Loading notifications…</p>}
      {query.data &&
        (items.length === 0 ? (
          <p className="shopEmpty">
            {tab === "unread"
              ? "No unread notifications."
              : "No notifications match this view."}
          </p>
        ) : (
          items.map((entry) => (
            <div className="demoRow notificationRow" key={entry.id}>
              <Icon
                name={
                  entry.kind === "chat"
                    ? "message"
                    : entry.kind === "appointments"
                      ? "calendar"
                      : "notifications"
                }
              />
              <div>
                <strong>{entry.title}</strong>
                <small>
                  {notificationKinds[entry.kind]} ·{" "}
                  {new Date(entry.occurred_at).toLocaleString("en-AE", {
                    timeZone: "Asia/Dubai",
                  })}
                </small>
              </div>
              {!entry.read && <span className="statusPill">New</span>}
              <div className="notificationActions">
                <button
                  className="outlineAction"
                  disabled={busy}
                  onClick={() => void mutate("read", entry, true)}
                >
                  Open
                </button>
                <button
                  className="outlineAction"
                  disabled={busy}
                  onClick={() =>
                    void mutate(entry.read ? "unread" : "read", entry)
                  }
                >
                  {entry.read ? "Mark unread" : "Mark read"}
                </button>
                <button
                  className="outlineAction"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Remove this notification from your history?",
                      )
                    )
                      void mutate("delete", entry);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        ))}
      {cursor && (
        <button className="outlineAction" onClick={() => setCursor(undefined)}>
          Latest notifications
        </button>
      )}
      {query.data?.hasMore && last && (
        <button
          className="outlineAction"
          onClick={() => setCursor({ time: last.cursor_at, id: last.id })}
        >
          Older notifications
        </button>
      )}
    </section>
  );
}

function PushSettings({
  data,
  feed,
  onChange,
}: {
  data: Workspace;
  feed: Feed;
  onChange: () => void;
}) {
  const available = supportedPush();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const current = feed.devices.find((device) => device.current);
  async function update(action: () => Promise<void>) {
    setBusy(true);
    setNotice("");
    try {
      await action();
      onChange();
      window.dispatchEvent(new Event("pio:notifications"));
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Push settings could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="publishForm">
      <h2>Device notifications</h2>
      <p>
        {!available
          ? "This browser cannot enable push here. On iPhone and iPad, open Pass It On from the Home Screen."
          : !feed.publicKey
            ? "Push is unavailable on this environment."
            : current
              ? "Push is enabled on this device."
              : "Enable system alerts on this device."}
      </p>
      {available && feed.publicKey && !current && (
        <button
          disabled={busy}
          onClick={() =>
            void update(() => subscribePush(data.csrf, feed.publicKey!))
          }
        >
          Enable push on this device
        </button>
      )}
      {feed.devices.length > 0 && (
        <ul>
          {feed.devices.map((device) => (
            <li key={device.id}>
              {device.current ? "This device" : "Device"} ·{" "}
              {new Date(device.created_at).toLocaleDateString("en-AE", {
                timeZone: "Asia/Dubai",
              })}{" "}
              <button
                className="outlineAction"
                disabled={busy}
                onClick={() =>
                  void update(async () => {
                    await deviceCommand(data.csrf, {
                      action: "disable",
                      id: device.id,
                    });
                    if (device.current && available) {
                      const registration =
                        await navigator.serviceWorker.getRegistration();
                      await (
                        await registration?.pushManager.getSubscription()
                      )?.unsubscribe();
                    }
                  })
                }
              >
                Disable push
              </button>
            </li>
          ))}
        </ul>
      )}
      <Feedback>{notice}</Feedback>
    </section>
  );
}
