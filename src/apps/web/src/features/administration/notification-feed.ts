"use client";
import { useEffect, useRef, useState } from "react";

export const notificationKinds = {
  announcement: "Announcements",
  chat: "Chat",
  appointments: "Appointments",
  reservations: "Reservations",
  listing: "Marketplace",
  membership: "Community membership",
  transaction: "Transactions",
  escalation: "Deal oversight",
} as const;
export type Kind = keyof typeof notificationKinds;
export type Entry = {
  id: string;
  kind: Kind;
  title: string;
  occurred_at: string;
  cursor_at: string;
  target: string;
  community_id: string;
  read: boolean;
};
export type Feed = {
  items: Entry[];
  unread: number;
  hasMore: boolean;
  publicKey: string | null;
  devices: { id: string; created_at: string; current: boolean }[];
  preferences: {
    announcements: boolean;
    chat: boolean;
    appointments: boolean;
    reservations: boolean;
  };
};

export function supportedPush() {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}
export async function deviceCommand(
  csrf: string,
  data: Record<string, unknown>,
) {
  const response = await fetch("/api/v1/notifications/device", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
    body: JSON.stringify(data),
  });
  if (!response.ok)
    throw Error("Device settings could not be saved. Try again.");
}
export async function subscribePush(csrf: string, key: string) {
  if (!supportedPush()) throw Error("This browser does not support Web Push.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted")
    throw Error(
      permission === "denied"
        ? "Push is blocked in browser settings. In-app notifications still work."
        : "Permission was not granted. You can enable push later.",
    );
  await navigator.serviceWorker.register("/pio-push.js");
  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const applicationServerKey = Uint8Array.from(
    atob(key.replaceAll("-", "+").replaceAll("_", "/")),
    (value) => value.charCodeAt(0),
  );
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    }));
  await deviceCommand(csrf, {
    action: "enable",
    ...{ endpoint: subscription.endpoint, keys: subscription.toJSON().keys },
  });
}
export function useNotificationBell(
  scope: string | null,
  csrf: string,
  activeChat: string,
  suppressToast: boolean,
) {
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState<Entry>();
  const previous = useRef(new Set<string>());
  const seenInitial = useRef(false);
  const current = useRef({ activeChat, suppressToast });
  useEffect(() => {
    current.current = { activeChat, suppressToast };
  }, [activeChat, suppressToast]);
  useEffect(() => {
    if (!scope) return;
    const abort = new AbortController();
    let pending = false;
    let lastPresence: boolean | undefined;
    previous.current = new Set();
    seenInitial.current = false;
    if (supportedPush())
      void navigator.serviceWorker.register("/pio-push.js").catch(() => {});
    async function sync() {
      if (
        pending ||
        abort.signal.aborted ||
        document.hidden ||
        !navigator.onLine
      )
        return;
      pending = true;
      try {
        const res = await fetch(
          "/api/v1/notifications?community=" + scope + "&tab=unread",
          { cache: "no-store", signal: abort.signal },
        );
        if (!res.ok) return;
        const feed: Feed = await res.json();
        if (abort.signal.aborted) return;
        setUnread(feed.unread);
        const newest = feed.items.find(
          (entry) =>
            !previous.current.has(entry.id) &&
            !(
              entry.kind === "chat" &&
              current.current.activeChat === entry.target
            ),
        );
        if (seenInitial.current && newest && !current.current.suppressToast) {
          const notify = () => {
            try {
              const key = "pio-toast-" + scope;
              const seen = (localStorage.getItem(key) ?? "").split(",");
              if (seen.includes(newest.id)) return;
              localStorage.setItem(
                key,
                [newest.id, ...seen.slice(0, 15)].join(","),
              );
            } catch {}
            if (!abort.signal.aborted && !document.hidden) setToast(newest);
          };
          if (navigator.locks)
            void navigator.locks
              .request("pio-notification-toast", notify)
              .catch(() => {});
          else notify();
        }
        previous.current = new Set(feed.items.map((item) => item.id));
        seenInitial.current = true;
        if (feed.devices.some((device) => device.current) && supportedPush()) {
          if (Notification.permission !== "granted") {
            for (const device of feed.devices.filter(
              (device) => device.current,
            ))
              void deviceCommand(csrf, {
                action: "disable",
                id: device.id,
              }).catch(() => {});
          } else {
            lastPresence = true;
            void deviceCommand(csrf, {
              action: "presence",
              visible: true,
            }).catch(() => {});
          }
        }
      } catch {
      } finally {
        pending = false;
      }
    }
    function visibility() {
      if (document.hidden && lastPresence) {
        lastPresence = false;
        void deviceCommand(csrf, { action: "presence", visible: false }).catch(
          () => {},
        );
      } else void sync();
    }
    const timer = window.setInterval(sync, 4000);
    void sync();
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("online", sync);
    window.addEventListener("pio:notifications", sync);
    return () => {
      abort.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("online", sync);
      window.removeEventListener("pio:notifications", sync);
    };
  }, [scope, csrf]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(undefined), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  return { unread, toast, dismiss: () => setToast(undefined) };
}
