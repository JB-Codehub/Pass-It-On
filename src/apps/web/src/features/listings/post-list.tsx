"use client";
import { useState } from "react";
import type { Workspace, Send, OwnedPost } from "./portal-types";
import { Composer } from "./composer";
import { Icon } from "../administration/shop-shell";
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
export function PostList({ data, send }: { data: Workspace; send: Send }) {
  const [creating, setCreating] = useState(false),
    [editing, setEditing] = useState<OwnedPost | null>(null),
    [notice, setNotice] = useState(""),
    [filter, setFilter] = useState(""),
    [busy, setBusy] = useState(false);
  const posts = data.mine ?? [];
  if (creating || editing)
    return (
      <>
        <button
          className="backLink"
          onClick={() => {
            setCreating(false);
            setEditing(null);
          }}
        >
          Back to my posts
        </button>
        <Composer
          data={data}
          send={send}
          existing={editing ?? undefined}
          done={(message) => {
            setNotice(message);
            setFilter("");
            setCreating(false);
            setEditing(null);
          }}
        />
      </>
    );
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
          ...Object.keys(labels).filter((s) =>
            posts.some((p) => p.status === s),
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
      <p role="status">{notice}</p>
      {!posts.length && (
        <p className="shopEmpty">
          {data.canPost
            ? "Your drafts and submitted posts will appear here."
            : "An approved resident membership is required to post."}
        </p>
      )}
      {posts
        .filter((p) => !filter || p.status === filter)
        .map((p) => (
          <div className="demoRow" key={p.id}>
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
    </section>
  );
}
