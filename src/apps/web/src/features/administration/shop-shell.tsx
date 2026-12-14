"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ProfileFace } from "./profile-card";
import type { Workspace } from "../listings/portal-types";
export function Icon({ name }: { name: string }) {
  return (
    <Image
      aria-hidden
      src={"/assets/ui-icons/" + name + ".svg"}
      alt=""
      width={20}
      height={20}
      unoptimized
    />
  );
}
const groups = [
  [
    "Discover",
    [
      ["Home", "home"],
      ["Marketplace", "marketplace"],
      ["Offers & services", "services"],
    ],
  ],
  [
    "Community",
    [
      ["Community", "community"],
      ["Announcements", "notifications"],
    ],
  ],
  ["My workspace", [["Post & Sell", "add"]]],
] as const;
export function Shell({
  data,
  tab,
  go,
  search,
  logout,
  changeCommunity,
  children,
  staff,
  messaging,
  unread = 0,
}: {
  data: Workspace;
  tab: string;
  go: (v: string) => void;
  search: (q: string) => void;
  logout: () => void;
  changeCommunity: (id: string) => void;
  children: React.ReactNode;
  staff: boolean;
  messaging: boolean;
  unread?: number;
}) {
  const [q, setQ] = useState(""),
    [drawer, setDrawer] = useState(false);
  const availableCommunities = data.communities.filter(
    (c) => c.status === "ACTIVE" && (c.canManage || c.id === data.scope),
  );
  const selectedCommunity = availableCommunities.some(
    (c) => c.id === data.scope,
  )
    ? (data.scope ?? "")
    : "";
  const nav = (v: string) => {
    go(v);
    setDrawer(false);
  };
  return (
    <div className="storefront">
      <div className="storeTop">
        <button
          className="mobileMenu"
          aria-label="Open navigation"
          aria-expanded={drawer}
          onClick={() => setDrawer(!drawer)}
        >
          ☰
        </button>
        <button
          className="storeBrand"
          onClick={() => nav("Home")}
          aria-label="Pass It On home"
        >
          <Image
            src="/assets/brand/brand-mark.webp"
            alt=""
            width={48}
            height={48}
          />
          <span>
            <b>Pass It On</b>
            <small>Good things, another chapter</small>
          </span>
        </button>
        <form
          className="storeSearch"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            search(q.trim());
            setDrawer(false);
          }}
        >
          <Icon name="search" />
          <input
            aria-label="Search marketplace"
            type="search"
            maxLength={120}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search for pre-loved items…"
          />
          <button aria-label="Search listings">Search</button>
        </form>
        <div className="storeScope">
          <Icon name="community" />
          {availableCommunities.length === 0 ? (
            <span className="storeScopeEmpty" role="status">
              No community
            </span>
          ) : (
            <select
              aria-label="Active community"
              value={selectedCommunity}
              onChange={(e) => changeCommunity(e.target.value)}
            >
              {!selectedCommunity && (
                <option disabled value="">
                  Choose community
                </option>
              )}
              {availableCommunities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
        {data.canPost && (
          <button
            className="topNotifications"
            aria-label="Notifications"
            aria-current={tab === "Notifications" ? "page" : undefined}
            onClick={() => nav("Notifications")}
          >
            <Icon name="notifications" />
            {unread > 0 && (
              <span className="notificationBadge" aria-hidden="true">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>
        )}
        <Link
          className="headerProfile"
          href={staff ? "/profile?from=admin" : "/profile"}
          aria-label="My profile"
          prefetch={false}
        >
          <ProfileFace
            name={data.profile.name}
            photo={
              data.profile.avatar
                ? "data:image/webp;base64," + data.profile.avatar
                : null
            }
          />
        </Link>
      </div>
      <div className="storeFrame">
        <aside
          className={"storeSide" + (drawer ? " expanded" : "")}
          aria-label="Main menu"
        >
          {groups.map(([label, links]) => (
            <div className="sideGroup" key={label}>
              <small>{label}</small>
              {links.map(([name, icon]) => (
                <button
                  key={name}
                  aria-current={tab === name ? "page" : undefined}
                  onClick={() => nav(name)}
                >
                  <Icon name={icon} />
                  {name}
                </button>
              ))}
            </div>
          ))}
          {messaging && (
            <div className="sideGroup">
              {!staff && (
                <button
                  aria-current={tab === "Saved items" ? "page" : undefined}
                  onClick={() => nav("Saved items")}
                >
                  <Icon name="heart" /> Saved items
                </button>
              )}
              <button
                aria-current={tab === "Chat" ? "page" : undefined}
                onClick={() => nav("Chat")}
              >
                <Icon name="message" />
                Chat
              </button>
              <button
                aria-current={tab === "Transactions" ? "page" : undefined}
                onClick={() => nav("Transactions")}
              >
                <Icon name="transaction" /> Transactions
              </button>
            </div>
          )}
          {staff && (
            <div className="sideGroup">
              <small>Administration</small>
              {[
                ["Providers", "services"],
                ["Services", "marketplace"],
                ["Users", "profile"],
                ["Admin", "settings"],
                ["Deal oversight", "transaction"],
              ].map(([name, icon]) => (
                <button
                  key={name}
                  aria-current={tab === name ? "page" : undefined}
                  onClick={() => nav(name)}
                >
                  <Icon name={icon} />
                  {name}
                </button>
              ))}
            </div>
          )}
          <button onClick={logout}>
            <Icon name="logout" />
            Sign out
          </button>
        </aside>
        <div className="storeContent">{children}</div>
      </div>
      <div className="storeBottom">
        {[
          ["Home", "home"],
          ["Marketplace", "marketplace"],
          ["Post & Sell", "add"],
          ["Community", "community"],
          ...(messaging ? [["Chat", "message"]] : []),
        ].map(([t, i]) => (
          <button
            key={t}
            aria-current={tab === t ? "page" : undefined}
            onClick={() => nav(t)}
          >
            <Icon name={i} />
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
