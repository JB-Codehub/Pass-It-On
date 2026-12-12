"use client";
import { useRef, useState } from "react";
import type { Workspace, Send } from "../listings/portal-types";
export function CommunityPanel({
  data,
  send,
}: {
  data: Workspace;
  send: Send;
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
      const result = await send({
        operation: "invite-admin",
        communityId: data.scope,
        name: fields.get("name"),
        phone: String(fields.get("phone")).replace(/[ ()-]/g, ""),
        tokenHash,
      });
      if (result) {
        setAdminLink(
          result.invitationIssued
            ? location.origin + "/join/" + adminToken.current
            : "",
        );
        setNotice(
          result.invitationIssued
            ? "Invitation created. Share the activation link with the administrator."
            : "Community admin access granted to this account.",
        );
        adminToken.current = "";
        form.reset();
      }
    } finally {
      setInviting(false);
    }
  }
  if (
    !data.scope ||
    data.communities.find((c) => c.id === data.scope)?.status === "DRAFT"
  )
    return <p>Select an active community to continue.</p>;
  return (
    <section className="communityTools">
      <h2>Administrators</h2>
      {data.administrators?.map((a) => (
        <div className="demoRow" key={a.id}>
          <strong>{a.name}</strong>
        </div>
      ))}
      {data.communities.some(
        (community) => community.id === data.scope && community.canManage,
      ) && (
        <>
          <form className="publishForm" onSubmit={inviteAdmin}>
            <h3>Add a community administrator</h3>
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
                  data.communities.find((c) => c.id === data.scope)?.name ?? ""
                }
                readOnly
              />
            </label>
            <button disabled={inviting}>Add administrator</button>
          </form>
          {adminLink && (
            <p>
              <a href={adminLink}>Open admin activation link</a>
            </p>
          )}
        </>
      )}
      <p role="status">{notice}</p>
    </section>
  );
}
