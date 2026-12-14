"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Feedback } from "../feedback/feedback";
import Link from "next/link";

import { CommunityForm, CommunitySummary } from "./community-settings";
import Image from "next/image";
import { Shell, Icon } from "./shop-shell";
import { ShopHome } from "./shop-home";
import { Browse } from "../listings/browse";
import {
  Publishing,
  ResidentPublishing,
  type PublishingTab,
} from "./publishing";
import { NotificationCenter } from "./notification-center";
import {
  useNotificationBell,
  type Entry,
  type Kind,
} from "./notification-feed";
import { Inbox } from "../listings/inbox";
import { PostList } from "../listings/post-list";
import { SavedItems } from "../listings/saved-items";
import { Gallery } from "../listings/gallery";
import type { Workspace, Product, Send } from "../listings/portal-types";
import { CommunityInvitations } from "./community-invitations";
import { FormDialog } from "./form-dialog";
import { CommunityPanel } from "./community-panel";
import { ProfileCard, ProfileSearch } from "./profile-card";
export default function AdminHome({
  data,
  resident = false,
  initialTab,
  initialAdd,
  inspectCommunity = false,
  initialNotification,
  notificationUnavailable = false,
}: {
  data: Workspace;
  resident?: boolean;
  initialTab?: string;
  initialAdd?: boolean;
  inspectCommunity?: boolean;
  initialNotification?: Pick<Entry, "id" | "kind" | "target">;
  notificationUnavailable?: boolean;
}) {
  const [tab, setTab] = useState(
    initialTab ?? (resident ? "Marketplace" : "Home"),
  );
  const [query, setQuery] = useState("");
  const [communityForm, setCommunityForm] = useState<"create" | "edit" | null>(
    null,
  );
  const community = data.communities.find((c) => c.id === data.scope);
  const isDraft = community?.status === "DRAFT";
  const [searches, setSearches] = useState<Record<string, number>>({});
  const [userQuery, setUserQuery] = useState("");
  const visibleMembers = data.members.filter((member) =>
    [
      member.name,
      member.resident_type,
      member.status,
      member.building,
      member.unit,
    ].some((value) => value?.toLowerCase().includes(userQuery)),
  );
  const [chat, setChat] = useState({
    id: "",
    mode: "Chat" as "Chat" | "Appointment" | "Reservation",
  });
  const [activeThread, setActiveThread] = useState("");
  const [focusedPost, setFocusedPost] = useState("");
  const bell = useNotificationBell(
    data.canPost ? data.scope : null,
    data.csrf,
    tab === "Chat" ? activeThread : "",
    tab === "Notifications",
  );
  function search(value: string) {
    if (value) {
      const key = value.toLowerCase();
      setSearches((current) => ({
        ...current,
        [key]: (current[key] ?? 0) + 1,
      }));
    }
    setQuery(value);
    setTab("Marketplace");
  }
  const popular = Object.entries(searches)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([q]) => q);
  const router = useRouter();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const retry = useRef({ signature: "", key: "" });
  const command = useCallback(
    async (body: Record<string, unknown>) => {
      setBusy(true);
      const signature = JSON.stringify(body);
      if (retry.current.signature !== signature)
        retry.current = { signature, key: crypto.randomUUID() };
      try {
        const response = await fetch("/api/v1/workspace", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": data.csrf,
            "Idempotency-Key": retry.current.key,
          },
          body: signature,
        });
        if (!response.ok) {
          const failure = await response.json().catch(() => null);
          setError(
            response.status === 409 && typeof failure?.message === "string"
              ? failure.message
              : "This action could not be completed. Check the details and try again.",
          );
          return;
        }
        const result = await response.json();
        setError("");
        retry.current.signature = "";
        if (
          body.operation !== "set-saved-item" &&
          body.operation !== "save-compose-draft" &&
          body.operation !== "notification-state" &&
          body.operation !== "read-notification"
        )
          router.refresh();
        return result;
      } catch {
        setError("Connection unavailable. Try again.");
      } finally {
        setBusy(false);
      }
    },
    [data.csrf, router],
  );
  const openNotification = useCallback(
    (kind: Kind, id: string) => {
      if (kind === "escalation") {
        router.push("/admin/deals?case=" + encodeURIComponent(id));
        return;
      }
      if (kind === "listing") {
        setFocusedPost(id);
        setTab("Post & Sell");
        return;
      }
      if (kind === "membership") {
        setTab("Community");
        return;
      }
      if (kind === "announcement") {
        setTab("Announcements");
        requestAnimationFrame(() =>
          document.getElementById("announcement-" + id)?.scrollIntoView(),
        );
        return;
      }
      setChat({
        id,
        mode:
          kind === "appointments"
            ? "Appointment"
            : kind === "reservations"
              ? "Reservation"
              : "Chat",
      });
      setTab(kind === "transaction" ? "Transactions" : "Chat");
    },
    [router],
  );
  const opened = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!initialNotification || opened.current === initialNotification.id)
      return;
    opened.current = initialNotification.id;
    void command({
      operation: "notification-state",
      action: "read",
      id: initialNotification.id,
      communityId: data.scope,
    }).then((result) => {
      if (result)
        openNotification(initialNotification.kind, initialNotification.target);
      window.dispatchEvent(new Event("pio:notifications"));
    });
  }, [initialNotification, command, openNotification, data.scope]);
  async function contact(
    listingId: string,
    mode: "Chat" | "Appointment" | "Reservation",
  ) {
    const result = await command({
      operation: "start-chat",
      communityId: data.scope,
      listingId,
    });
    if (result) {
      setChat({ id: result.id, mode });
      setTab("Chat");
    }
  }
  return (
    <Shell
      data={data}
      tab={tab}
      go={(name) => {
        setError("");
        if (name === "Deal oversight") {
          router.push("/admin/deals");
          return;
        }
        if (name === "Admin" || name === "Users") {
          const params = new URLSearchParams({ view: name.toLowerCase() });
          if (data.scope) params.set("community", data.scope);
          router.push("/admin?" + params);
          return;
        }
        setTab(name);
        setQuery("");
        if (name === "Community" && inspectCommunity)
          router.push("/admin?view=community");
      }}
      staff={!resident}
      messaging={data.canPost}
      unread={bell.unread}
      search={search}
      changeCommunity={(id) => router.push("/admin?community=" + id)}
      logout={async () => {
        const r = await fetch("/api/v1/auth/logout", {
          method: "POST",
          headers: { "X-CSRF-Token": data.csrf },
        });
        if (r.ok) window.location.replace("/login");
        else setError("Sign-out failed. Try again.");
      }}
    >
      <div className="portal shopPortal">
        {notificationUnavailable && (
          <Feedback tone="warning">
            This notification is no longer available to your account.
          </Feedback>
        )}
        {bell.toast && (
          <div className="postToast">
            <span role="status">{bell.toast.title}</span>
            <button
              onClick={() => {
                setTab("Notifications");
                bell.dismiss();
              }}
            >
              View notifications
            </button>
            <button aria-label="Dismiss notification" onClick={bell.dismiss}>
              ×
            </button>
          </div>
        )}
        {tab === "Marketplace" && (
          <Browse
            data={data}
            query={query}
            popular={popular}
            search={search}
            contact={contact}
            send={command}
          />
        )}
        {tab === "Saved items" && resident && data.canPost && (
          <SavedItems
            key={data.scope}
            data={data}
            send={command}
            browse={() => setTab("Marketplace")}
            contact={contact}
          />
        )}
        {tab === "Chat" && data.canPost && (
          <Inbox
            data={data}
            send={command}
            threadId={chat.id}
            mode={chat.mode}
            onActive={setActiveThread}
          />
        )}
        {tab === "Transactions" && data.canPost && (
          <Inbox
            data={data}
            send={command}
            threadId={chat.id}
            mode="Transactions"
          />
        )}
        {tab === "Post & Sell" && (
          <PostList
            data={data}
            send={command}
            staff={!resident}
            focusedPost={focusedPost}
          />
        )}
        {tab === "Home" && (
          <ShopHome
            data={data}
            resident={resident}
            go={setTab}
            contact={contact}
          />
        )}
        {tab === "Notifications" && data.canPost && (
          <NotificationCenter
            data={data}
            send={command}
            open={openNotification}
          />
        )}
        {tab === "Offers & services" && (
          <ResidentPublishing data={data} services />
        )}
        {tab === "Announcements" && resident && (
          <ResidentPublishing data={data} services={false} />
        )}
        {!resident &&
          ["Providers", "Services", "Announcements"].includes(tab) && (
            <Publishing
              key={tab + "-" + data.scope}
              tab={tab as PublishingTab}
              data={data}
              send={command}
              initialAdd={initialAdd && tab === initialTab}
              changeScope={(id, open) =>
                router.push(
                  "/admin?community=" +
                    id +
                    "&view=" +
                    tab.toLowerCase() +
                    (open ? "&add=1" : ""),
                )
              }
            />
          )}
        {tab === "Community" && !resident && (
          <>
            {!inspectCommunity && (
              <section className="communityDirectory">
                <div className="demoHeading">
                  <h1>Communities</h1>
                  {data.platform && (
                    <button
                      className="iconAction"
                      onClick={() => {
                        setError("");
                        setCommunityForm("create");
                      }}
                    >
                      <Icon name="add" /> Add community
                    </button>
                  )}
                </div>
                {data.communities.length ? (
                  <div className="communityCards">
                    {data.communities.map((c) => {
                      const card = (
                        <>
                          <span className="communityCover">
                            {c.cover ? (
                              <Image
                                src={"data:image/webp;base64," + c.cover}
                                alt=""
                                width={80}
                                height={80}
                                unoptimized
                              />
                            ) : (
                              c.name
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((w) => w[0])
                                .join("")
                                .toUpperCase()
                            )}
                          </span>
                          <span className="communityCardDetails">
                            <strong>{c.name}</strong>
                            <small>
                              <Icon name="location" />
                              {c.city ?? "Dubai"}
                            </small>
                          </span>
                          <span className="statusPill">
                            {c.status === "DRAFT" ? "Draft" : "Active"}
                          </span>
                        </>
                      );
                      return c.canManage ? (
                        <Link
                          className="communityCard"
                          href={"/admin?view=community&community=" + c.id}
                          key={c.id}
                        >
                          {card}
                        </Link>
                      ) : (
                        <div className="communityCard" key={c.id}>
                          {card}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="shopEmpty">
                    Add your first community to start inviting residents.
                  </p>
                )}
              </section>
            )}
            {communityForm && (
              <FormDialog
                title={
                  communityForm === "create"
                    ? "Add community"
                    : "Community settings"
                }
                onClose={() => {
                  setCommunityForm(null);
                  setError("");
                }}
              >
                <CommunityForm
                  data={data}
                  create={communityForm === "create"}
                  save={async (values) => {
                    const creating = communityForm === "create";
                    const result = await command({
                      operation: creating ? "community" : "community-settings",
                      ...(creating ? {} : { communityId: data.scope }),
                      ...values,
                    });
                    if (result) {
                      setCommunityForm(null);
                      if (creating)
                        router.push(
                          "/admin?view=community&community=" + result.id,
                        );
                    }
                    return !!result;
                  }}
                />
                <Feedback>{error}</Feedback>
              </FormDialog>
            )}
            {inspectCommunity && data.scope && (
              <section id="community-details">
                <Link className="backLink" href="/admin?view=community">
                  ‹ All communities
                </Link>
                <div className="demoHeading">
                  <h1>{community?.name}</h1>
                  <div className="formActions">
                    <button
                      className="outlineAction"
                      onClick={() => {
                        setError("");
                        setCommunityForm("edit");
                      }}
                    >
                      Community settings
                    </button>
                    {!isDraft && community?.canManage && (
                      <button
                        className="outlineAction"
                        onClick={() =>
                          router.push(
                            "/admin?view=admin&add=1&community=" + data.scope,
                          )
                        }
                      >
                        <Icon name="add" /> Add administrator
                      </button>
                    )}
                  </div>
                </div>
                {isDraft && <p className="statusPill">Draft</p>}
                {isDraft && data.platform && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      command({
                        operation: "activate-community",
                        communityId: data.scope,
                        id: data.scope,
                        version: community?.version,
                      })
                    }
                  >
                    Activate community
                  </button>
                )}
                {data.stats && !isDraft && (
                  <div className="communityStats">
                    {[
                      ["Residents", data.stats.residents, "community"],
                      ["Pending residents", data.stats.pending, "pending"],
                      ["Published posts", data.stats.published, "marketplace"],
                      ["Posts in review", data.stats.review, "checklist"],
                      ["Sold items", data.stats.sold, "transaction"],
                    ].map(([label, value, icon]) => (
                      <div key={label}>
                        <Icon name={String(icon)} />
                        <b>{value}</b>
                        <small>{label}</small>
                      </div>
                    ))}
                  </div>
                )}
                <CommunitySummary details={data.details} />
                {!isDraft && (
                  <CommunityInvitations
                    data={data}
                    send={command}
                    busy={busy}
                  />
                )}
                {!isDraft &&
                  (
                    [
                      [
                        "Resident applications",
                        "approve-member",
                        data.members.filter((m) => m.status === "PENDING"),
                      ],
                      [
                        "Listing review",
                        "publish",
                        data.items.filter((i) => i.status === "PENDING_REVIEW"),
                      ],
                    ] as const
                  ).map(([label, operation, rows]) => (
                    <section key={operation}>
                      <h3>{label}</h3>
                      {rows.length ? (
                        <ul>
                          {rows.map((row) => (
                            <li key={row.id}>
                              {"title" in row ? row.title : row.name}
                              {"media" in row && (
                                <details>
                                  <summary>Inspect listing</summary>
                                  <Gallery item={row} />
                                  <RejectPostForm
                                    data={data}
                                    row={row}
                                    send={command}
                                    busy={busy}
                                  />
                                </details>
                              )}{" "}
                              <button
                                disabled={busy}
                                onClick={() =>
                                  command({
                                    operation,
                                    communityId: data.scope,
                                    id: row.id,
                                    version: row.version,
                                  })
                                }
                              >
                                {operation === "publish"
                                  ? "Publish"
                                  : "Approve"}
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>No requests awaiting review.</p>
                      )}
                    </section>
                  ))}
              </section>
            )}
          </>
        )}
        {tab === "Users" && !resident && (
          <section>
            <h1>Users</h1>
            <ProfileSearch
              label="Resident directory"
              placeholder="Search by name, status or unit…"
              onSearch={setUserQuery}
            />
            {data.stats && (
              <div className="communityStats">
                <div>
                  <Icon name="community" />
                  <b>{data.stats.residents}</b>
                  <small>Total residents</small>
                </div>
                <div>
                  <Icon name="pending" />
                  <b>{data.stats.pending}</b>
                  <small>Pending approval</small>
                </div>
              </div>
            )}
            {Array.from(
              new Set([
                "PENDING",
                "APPROVED",
                ...data.members.map((m) => m.status),
              ]),
            ).map((status) => (
              <section key={status}>
                <h2>
                  {status === "PENDING"
                    ? "Pending approval"
                    : status[0] + status.slice(1).toLowerCase()}
                </h2>
                <div className="directoryGrid">
                  {visibleMembers
                    .filter((m) => m.status === status)
                    .map((m) => (
                      <ProfileCard
                        key={m.id}
                        name={m.name}
                        photo={
                          m.avatar
                            ? "data:image/webp;base64," + m.avatar
                            : undefined
                        }
                        detail={[m.resident_type, m.building, m.unit]
                          .filter(Boolean)
                          .join(" · ")}
                        active={status === "APPROVED"}
                        status={
                          status === "PENDING"
                            ? "Pending approval"
                            : status === "APPROVED"
                              ? "Active"
                              : "Inactive"
                        }
                        lastLogin={m.last_login}
                        action={
                          status === "PENDING" && (
                            <button
                              disabled={busy}
                              onClick={() =>
                                command({
                                  operation: "approve-member",
                                  communityId: data.scope,
                                  id: m.id,
                                  version: m.version,
                                })
                              }
                            >
                              Approve
                            </button>
                          )
                        }
                      />
                    ))}
                </div>
                {!visibleMembers.some((m) => m.status === status) && (
                  <p>No residents in this group.</p>
                )}
              </section>
            ))}
          </section>
        )}
        {tab === "Admin" && !resident && (
          <CommunityPanel data={data} send={command} initialAdd={initialAdd} />
        )}
        {tab === "Community" && (
          <>{resident && <CommunitySummary details={data.details} />}</>
        )}
        <Feedback>{!communityForm ? error : undefined}</Feedback>
      </div>
    </Shell>
  );
}

function RejectPostForm({
  data,
  row,
  send,
  busy,
}: {
  data: Workspace;
  row: Product;
  send: Send;
  busy: boolean;
}) {
  return (
    <form
      className="filters"
      onSubmit={async (e) => {
        e.preventDefault();
        await send({
          operation: "reject-post",
          communityId: data.scope,
          id: row.id,
          version: row.version,
          reason: new FormData(e.currentTarget).get("reason"),
        });
      }}
    >
      <label>
        Reason for rejection
        <input name="reason" maxLength={400} required />
      </label>
      <button disabled={busy}>Reject post</button>
    </form>
  );
}
