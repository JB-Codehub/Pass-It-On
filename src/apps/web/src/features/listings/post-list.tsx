"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Workspace, Send, OwnedPost } from "./portal-types";
import { Composer } from "./composer";
import { Icon } from "../administration/shop-shell";
import { Feedback } from "../feedback/feedback";
import type { WorkingDraft } from "./working-draft";
const labels: Record<string, string> = {
  DRAFT: "Draft",
  PENDING_REVIEW: "Pending approval",
  VERIFICATION_PENDING: "Verification pending",
  PUBLISHED: "Published",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  ARCHIVED: "Archived",
  RESERVED: "Reserved",
  SOLD: "Sold",
};
export function PostList({
  data,
  send,
  staff = false,
  focusedPost,
}: {
  data: Workspace;
  send: Send;
  staff?: boolean;
  focusedPost?: string;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false),
    [editing, setEditing] = useState<OwnedPost | null>(null),
    [recovered, setRecovered] = useState<WorkingDraft>(),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [filter, setFilter] = useState(""),
    [busy, setBusy] = useState(false);
  const posts = data.mine ?? [];
  const drafts = data.composeDrafts ?? [];
  useEffect(() => {
    if (focusedPost)
      document
        .getElementById("own-post-" + focusedPost)
        ?.scrollIntoView({ block: "center" });
  }, [focusedPost]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  function closeComposer() {
    setCreating(false);
    setEditing(null);
    setRecovered(undefined);
    router.refresh();
  }
  const composer =
    creating || editing || recovered ? (
      <Composer
        data={data}
        modal={staff}
        send={send}
        existing={editing ?? undefined}
        recovered={recovered}
        back={closeComposer}
        done={(message) => {
          setNotice(message);
          setFilter("");
          closeComposer();
        }}
      />
    ) : null;
  if (!staff && composer) return composer;
  return (
    <section className="postList">
      <div className="demoHeading">
        <h1>My posts</h1>
        {data.canPost && (
          <button className="iconAction" onClick={() => setCreating(true)}>
            <Icon name="add" /> Add post
          </button>
        )}
      </div>
      <div className="scrollChips categoryStrip">
        {[
          "",
          ...Object.keys(labels).filter(
            (s) =>
              posts.some((p) => p.status === s) ||
              (s === "DRAFT" && drafts.length > 0),
          ),
        ].map((s) => (
          <button
            key={s}
            aria-pressed={s === filter}
            onClick={() => setFilter(s)}
          >
            {labels[s] ?? "All posts"}
          </button>
        ))}
      </div>
      {notice && (
        <div className="postToast">
          <span aria-hidden="true">✓</span>
          <span role="status">{notice}</span>
          <button
            type="button"
            aria-label="Dismiss confirmation"
            onClick={() => setNotice("")}
          >
            ×
          </button>
        </div>
      )}
      <Feedback>{error}</Feedback>
      {focusedPost && !posts.some((post) => post.id === focusedPost) && (
        <Feedback tone="warning">This listing is no longer available.</Feedback>
      )}
      {!posts.length && !drafts.length && (
        <p className="shopEmpty">
          {data.canPost
            ? "Your drafts and submitted posts will appear here."
            : staff
              ? "Select an active community to post an item."
              : "An approved resident membership is required to post."}
        </p>
      )}
      {(!filter || filter === "DRAFT") &&
        drafts.map((draft) => (
          <div key={draft.id} className="demoRow">
            <Icon name="box" />
            <div>
              <strong>{draft.title?.trim() || "Untitled draft"}</strong>
              <small>Saved automatically</small>
            </div>
            <span className="statusPill">Draft</span>
            <button
              type="button"
              className="outlineAction"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const response = await fetch(
                    "/api/v1/workspace?mode=compose-draft&draft=" +
                      draft.id +
                      (data.scope ? "&community=" + data.scope : ""),
                    { cache: "no-store" },
                  );
                  if (!response.ok) throw Error();
                  const saved: WorkingDraft = await response.json();
                  const original = posts.find(
                    (post) =>
                      post.id === saved.listing_id &&
                      post.version === saved.listing_version &&
                      !post.reserved &&
                      ["DRAFT", "PUBLISHED"].includes(post.status),
                  );
                  if (saved.listing_id && !original) {
                    setError(
                      "The original post has changed. Open its latest version from My posts.",
                    );
                    return;
                  }
                  setEditing(original ?? null);
                  setRecovered(saved);
                } catch {
                  setError("Couldn’t open this draft. Try again.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Continue draft
            </button>
            <button
              type="button"
              className="outlineAction"
              disabled={busy}
              onClick={async () => {
                if (!window.confirm("Archive this draft?")) return;
                setBusy(true);
                try {
                  if (
                    await send({
                      operation: "archive-compose-draft",
                      communityId: data.scope,
                      id: draft.id,
                      version: draft.version,
                    })
                  )
                    setNotice("Draft archived.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Archive draft
            </button>
          </div>
        ))}
      {posts
        .filter((p) => !filter || p.status === filter)
        .map((p) => (
          <div
            className="demoRow"
            key={p.id}
            id={"own-post-" + p.id}
            data-highlighted={p.id === focusedPost}
          >
            <Icon name="box" />
            <div>
              <strong>{p.title}</strong>
              <small>
                {p.price_type === "FREE" ? "Free" : "AED " + p.price_amount}
              </small>
              {p.moderation_reason && <small>{p.moderation_reason}</small>}
            </div>
            <span className="statusPill">{labels[p.status] ?? p.status}</span>
            {["DRAFT", "PUBLISHED"].includes(p.status) && !p.reserved && (
              <button className="outlineAction" onClick={() => setEditing(p)}>
                Edit
              </button>
            )}
            {p.status === "DRAFT" && (
              <button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    if (
                      await send({
                        operation: "submit-draft",
                        communityId: data.scope,
                        id: p.id,
                        version: p.version,
                      })
                    ) {
                      setFilter("");
                      setNotice("Post submitted.");
                    }
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Submit draft
              </button>
            )}
            {[
              "DRAFT",
              "PENDING_REVIEW",
              "PUBLISHED",
              "REJECTED",
              "WITHDRAWN",
            ].includes(p.status) && (
              <button
                className="outlineAction"
                disabled={busy}
                onClick={async () => {
                  const withdraw = ["PENDING_REVIEW", "PUBLISHED"].includes(
                    p.status,
                  );
                  if (
                    !window.confirm(
                      withdraw
                        ? "Withdraw this post from the community?"
                        : "Archive this post?",
                    )
                  )
                    return;
                  setBusy(true);
                  try {
                    if (
                      await send({
                        operation: "retire-post",
                        communityId: data.scope,
                        id: p.id,
                        version: p.version,
                        action: withdraw ? "WITHDRAWN" : "ARCHIVED",
                      })
                    ) {
                      setFilter("");
                      setNotice(
                        withdraw ? "Post withdrawn." : "Post archived.",
                      );
                    }
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {["PENDING_REVIEW", "PUBLISHED"].includes(p.status)
                  ? "Withdraw"
                  : "Archive"}
              </button>
            )}
          </div>
        ))}
      {composer}
    </section>
  );
}
