"use client";
import { useRef, useState } from "react";
import type { Workspace, Send } from "../listings/portal-types";
export function CommunityPanel({
  data,
  send,
  staff,
  adminOnly = false,
}: {
  data: Workspace;
  send: Send;
  staff: boolean;
  adminOnly?: boolean;
}) {
  const [notice, setNotice] = useState("");
  const [adminLink, setAdminLink] = useState(""),
    [inviting, setInviting] = useState(false);
  const adminToken = useRef("");
  async function inviteAdmin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      fields = new FormData(form);
    setInviting(true);
    try {
      adminToken.current ||= btoa(
        String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
      )
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");
      const tokenHash = Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(adminToken.current),
          ),
        ),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
      if (
        await send({
          operation: "invite-admin",
          communityId: data.scope,
          name: fields.get("name"),
          phone: String(fields.get("phone")).replace(/[ ()-]/g, ""),
          tokenHash,
        })
      ) {
        setAdminLink(location.origin + "/join/" + adminToken.current);
        adminToken.current = "";
        form.reset();
      }
    } finally {
      setInviting(false);
    }
  }
  async function save(e: React.FormEvent<HTMLFormElement>, operation: string) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (await send({ operation, communityId: data.scope, ...values })) {
      form.reset();
      setNotice("Saved to this community.");
    }
  }
  if (!data.scope) return <p>Select a managed community to continue.</p>;
  return (
    <section className="communityTools">
      <h2>Community desk</h2>
      {staff && (
        <>
          {adminOnly && (
            <details>
              <summary>Administrators</summary>
              {data.administrators?.map((a) => (
                <p key={a.id}>{a.name}</p>
              ))}
              {data.platform && (
                <section>
                  <h3>Invite a new administrator</h3>
                  <form onSubmit={inviteAdmin}>
                    <label>
                      Full name
                      <input name="name" required maxLength={100} />
                    </label>
                    <label>
                      Phone with country code
                      <input name="phone" type="tel" required maxLength={40} />
                    </label>
                    <label>
                      Role
                      <input value="Community Admin" readOnly />
                    </label>
                    <label>
                      Community
                      <input
                        value={
                          data.communities.find((c) => c.id === data.scope)
                            ?.name ?? ""
                        }
                        readOnly
                      />
                    </label>
                    <button disabled={inviting}>Create admin invitation</button>
                  </form>
                  {adminLink && (
                    <p>
                      <a href={adminLink}>Open admin activation link</a>
                    </p>
                  )}
                </section>
              )}
              {data.platform && (
                <form onSubmit={(e) => save(e, "grant")}>
                  <label>
                    Approved resident
                    <select
                      aria-label="Approved resident"
                      required
                      name="memberId"
                      defaultValue=""
                    >
                      <option value="">Select a resident</option>
                      {data.members
                        .filter((m) => m.status === "APPROVED")
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <button>Assign community admin</button>
                </form>
              )}
            </details>
          )}
        </>
      )}
      <p role="status">{notice}</p>
    </section>
  );
}
