"use client";
import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  CommunityForm,
  CommunitySummary,
  InvitePreview,
} from "./community-settings";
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
import { Inbox } from "../listings/inbox";
import { PostList } from "../listings/post-list";
import { Gallery } from "../listings/gallery";
import type { Workspace, Product, Send } from "../listings/portal-types";
import { FormDialog } from "./form-dialog";
import { CommunityPanel } from "./community-panel";
export default function AdminHome({
  data,
  resident = false,
  initialTab,
  initialAdd,
  inspectCommunity = false,
}: {
  data: Workspace;
  resident?: boolean;
  initialTab?: string;
  initialAdd?: boolean;
  inspectCommunity?: boolean;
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
  const [maxUses, setMaxUses] = useState(1);
  const [expiryDays, setExpiryDays] = useState(7);
  const [qrSize, setQrSize] = useState(160);
  const [inviteId, setInviteId] = useState("");
  const [chat, setChat] = useState({
    id: "",
    mode: "Chat" as "Chat" | "Appointment" | "Reservation",
  });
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
    [busy, setBusy] = useState(false),
    [invitation, setInvitation] = useState("");
  const retry = useRef({ signature: "", key: "" });
  const inviteSecret = useRef("");
  const command = useCallback(
    async (body: Record<string, unknown>) => {
      setBusy(true);
      setError("");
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
        retry.current.signature = "";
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
  async function invite() {
    if (!inviteSecret.current)
      inviteSecret.current = btoa(
        String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
      )
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(inviteSecret.current),
    );
    const tokenHash = Array.from(new Uint8Array(hash), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    const result = await command({
      operation: "invite",
      communityId: data.scope,
      tokenHash,
      maxUses,
      expiryDays,
    });
    if (result) {
      setInviteId(result.id);
      setInvitation(location.origin + "/join/" + inviteSecret.current);
      inviteSecret.current = "";
    }
  }
  return (
    <Shell
      data={data}
      send={command}
      tab={tab}
      go={(name) => {
        setTab(name);
        setQuery("");
        if (name === "Community" && inspectCommunity)
          router.push("/admin?view=community");
      }}
      staff={!resident}
      messaging={data.canPost}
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
        {tab === "Marketplace" && (
          <Browse
            data={data}
            query={query}
            popular={popular}
            search={search}
            contact={contact}
          />
        )}
        {tab === "Chat" && data.canPost && (
          <Inbox
            data={data}
            send={command}
            threadId={chat.id}
            mode={chat.mode}
          />
        )}
        {tab === "Post & Sell" && <PostList data={data} send={command} />}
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
            open={(kind, id) => {
              if (kind === "announcement") {
                setTab("Announcements");
                requestAnimationFrame(() =>
                  document
                    .getElementById("announcement-" + id)
                    ?.scrollIntoView(),
                );
              } else {
                setChat({
                  id,
                  mode:
                    kind === "appointments"
                      ? "Appointment"
                      : kind === "reservations"
                        ? "Reservation"
                        : "Chat",
                });
                setTab("Chat");
              }
            }}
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
                {error && <p role="alert">{error}</p>}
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
                    {!isDraft && data.platform && (
                      <button
                        className="outlineAction"
                        onClick={() => setTab("Admin")}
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
                  <section className="inviteBlock">
                    <h3>QR & registration links</h3>
                    <div className="inviteOptions">
                      <label>
                        Maximum uses
                        <input
                          type="number"
                          min="1"
                          max="100"
                          step="1"
                          value={maxUses || ""}
                          onChange={(e) => setMaxUses(Number(e.target.value))}
                        />
                      </label>
                      <label>
                        Valid for
                        <select
                          value={expiryDays}
                          onChange={(e) =>
                            setExpiryDays(Number(e.target.value))
                          }
                        >
                          {[1, 3, 7, 14, 30].map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? "day" : "days"}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        QR size
                        <select
                          value={qrSize}
                          onChange={(e) => setQrSize(Number(e.target.value))}
                        >
                          <option value={160}>Screen</option>
                          <option value={480}>Print</option>
                        </select>
                      </label>
                    </div>
                    <button
                      disabled={
                        busy ||
                        !Number.isInteger(maxUses) ||
                        maxUses < 1 ||
                        maxUses > 100
                      }
                      onClick={invite}
                    >
                      Invite resident
                    </button>
                    {invitation && (
                      <InvitePreview url={invitation} size={qrSize} />
                    )}
                    {data.invitations?.length ? (
                      <details>
                        <summary>Manage registration links</summary>
                        {data.invitations.map((inv) => (
                          <div className="demoRow" key={inv.id}>
                            <div>
                              <strong>
                                {inv.use_count} / {inv.max_uses} uses
                              </strong>
                              <small>
                                Expires{" "}
                                {new Date(inv.expires_at).toLocaleString(
                                  "en-AE",
                                )}
                              </small>
                            </div>
                            {inv.revoked_at ? (
                              <span className="statusPill">Revoked</span>
                            ) : (
                              <button
                                className="outlineAction"
                                disabled={busy}
                                onClick={async () => {
                                  if (
                                    !window.confirm(
                                      "Revoke this registration link and QR code?",
                                    )
                                  )
                                    return;
                                  if (
                                    (await command({
                                      operation: "revoke-invite",
                                      communityId: data.scope,
                                      id: inv.id,
                                    })) &&
                                    inviteId === inv.id
                                  )
                                    setInvitation("");
                                }}
                              >
                                Revoke link
                              </button>
                            )}
                          </div>
                        ))}
                      </details>
                    ) : null}
                  </section>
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
                {data.members
                  .filter((m) => m.status === status)
                  .map((m) => (
                    <div className="demoRow" key={m.id}>
                      <Icon name="profile" />
                      <div>
                        <strong>{m.name}</strong>
                        <small>
                          {[m.resident_type, m.building, m.unit]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </div>
                      {status === "PENDING" && (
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
                      )}
                    </div>
                  ))}
                {!data.members.some((m) => m.status === status) && (
                  <p>No residents in this group.</p>
                )}
              </section>
            ))}
          </section>
        )}
        {tab === "Admin" && !resident && (
          <section>
            <h1>Admin</h1>
            <CommunityPanel data={data} send={command} />
          </section>
        )}
        {tab === "Community" && (
          <>{resident && <CommunitySummary details={data.details} />}</>
        )}
        {error && !communityForm && <p role="alert">{error}</p>}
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
