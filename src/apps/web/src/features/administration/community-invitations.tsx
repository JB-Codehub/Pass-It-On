"use client";
import { Feedback } from "../feedback/feedback";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toCanvas } from "qrcode";
import type { Send, Workspace } from "../listings/portal-types";
import { FormDialog } from "./form-dialog";
import { Icon } from "./shop-shell";

type Invite = {
  id: string;
  expires_at: string;
  use_count: number;
  max_uses: number;
  revoked_at: string | null;
  expired: boolean;
};
type SharedInvite = {
  token: string;
  expiresAt: string;
  maxUses: number;
  useCount: number;
};
const expires = (value: string) =>
  new Intl.DateTimeFormat("en-AE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dubai",
  }).format(new Date(value));

export function CommunityInvitations({
  data,
  send,
  busy,
}: {
  data: Workspace;
  send: Send;
  busy: boolean;
}) {
  const [dialog, setDialog] = useState<"create" | string | null>(null);
  const [notice, setNotice] = useState("");
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { maxUses: 1, expiryDays: 7 } });
  return (
    <section className="inviteBlock inviteCenter">
      <div className="demoHeading">
        <h2>QR &amp; registration links</h2>
        <button
          className="iconAction"
          onClick={() => {
            setNotice("");
            setDialog("create");
          }}
        >
          <Icon name="add" /> Invite resident
        </button>
      </div>
      <p role="status">{notice}</p>
      {data.invitations?.length ? (
        <ul className="invitationList">
          {data.invitations.map((invite: Invite) => {
            const status = invite.revoked_at
              ? "Revoked"
              : invite.expired
                ? "Expired"
                : invite.use_count >= invite.max_uses
                  ? "Used up"
                  : "Active";
            return (
              <li key={invite.id} className="demoRow">
                <Icon name="community" />
                <div>
                  <strong>Resident registration</strong>
                  <small>
                    {invite.use_count} of {invite.max_uses} used · Expires{" "}
                    {expires(invite.expires_at)} Dubai time
                  </small>
                </div>
                <span className="statusPill">{status}</span>
                {status === "Active" && (
                  <div className="inviteRowActions">
                    <button
                      className="outlineAction"
                      onClick={() => setDialog(invite.id)}
                    >
                      View QR &amp; link
                    </button>
                    <button
                      className="outlineAction"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          window.confirm("Revoke this registration link?") &&
                          (await send({
                            operation: "revoke-invite",
                            communityId: data.scope,
                            id: invite.id,
                          }))
                        )
                          setNotice("Registration link revoked.");
                      }}
                    >
                      Revoke
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p>Create a registration link or QR code to invite residents.</p>
      )}
      {dialog && (
        <FormDialog
          title={
            dialog === "create" ? "Invite residents" : "Share registration"
          }
          onClose={() => setDialog(null)}
        >
          {dialog === "create" ? (
            <form
              className="publishForm invitationForm"
              onSubmit={handleSubmit(async (values) => {
                setNotice("");
                const result = await send({
                  operation: "invite",
                  communityId: data.scope,
                  ...values,
                });
                if (result) setDialog(result.id);
                else
                  setNotice(
                    "The invitation could not be created. Check the options and try again.",
                  );
              })}
            >
              <p>
                Invite residents to{" "}
                {data.communities.find((c) => c.id === data.scope)?.name}.
              </p>
              <label>
                Maximum uses
                <input
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  required
                  {...register("maxUses", { valueAsNumber: true })}
                />
              </label>
              <label>
                Valid for
                <select {...register("expiryDays", { valueAsNumber: true })}>
                  {[1, 3, 7, 14, 30].map((days) => (
                    <option value={days} key={days}>
                      {days} {days === 1 ? "day" : "days"}
                    </option>
                  ))}
                </select>
              </label>
              <Feedback>{notice}</Feedback>
              <div className="formActions">
                <button disabled={isSubmitting || busy}>
                  Create QR &amp; link
                </button>
              </div>
            </form>
          ) : (
            <ShareInvitation
              id={dialog}
              onReplace={() => {
                setNotice("");
                setDialog("create");
              }}
            />
          )}
        </FormDialog>
      )}
    </section>
  );
}

function ShareInvitation({
  id,
  onReplace,
}: {
  id: string;
  onReplace: () => void;
}) {
  const [shared, setShared] = useState<SharedInvite | null>(null),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/v1/invitations/" + id + "/share", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.status === 409) {
          setError(
            "This earlier link can’t be reopened. Create a replacement link to share.",
          );
          return;
        }
        if (!response.ok) {
          setError(
            "This invitation is no longer available to share. Create a new link or try again.",
          );
          return;
        }
        setShared(await response.json());
        setError("");
      } catch (e) {
        if (!(e instanceof DOMException && e.name === "AbortError"))
          setError(
            "Couldn’t load the link. Check your connection and try again.",
          );
      }
    }
    void load();
    return () => controller.abort();
  }, [id, attempt]);
  if (error)
    return (
      <div>
        <Feedback>{error}</Feedback>
        <div className="formActions">
          <button
            className="outlineAction"
            onClick={() => {
              setAttempt((v) => v + 1);
            }}
          >
            Try again
          </button>
          <button onClick={onReplace}>Create a new link</button>
        </div>
      </div>
    );
  if (!shared) return <p role="status">Getting the registration link…</p>;
  const url = location.origin + "/join/" + shared.token;
  return <InvitationShare url={url} data={shared} />;
}

function InvitationShare({ url, data }: { url: string; data: SharedInvite }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    field = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState(""),
    [ready, setReady] = useState(false);
  useEffect(() => {
    const surface = canvas.current;
    if (surface)
      toCanvas(surface, url, {
        width: 480,
        margin: 4,
        errorCorrectionLevel: "M",
      })
        .then(() => {
          surface.style.removeProperty("width");
          surface.style.removeProperty("height");
          setReady(true);
        })
        .catch(() =>
          setStatus("Couldn’t draw the QR code. You can still copy the link."),
        );
  }, [url]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Registration link copied.");
    } catch {
      field.current?.focus();
      field.current?.select();
      setStatus("Link selected. Copy it using your device’s menu.");
    }
  }
  return (
    <div className="invitationShare">
      <div className="invitationQR">
        <canvas
          ref={canvas}
          aria-label="Resident invitation QR code"
          role="img"
          hidden={!ready}
        />
      </div>
      <div className="invitationShareDetails">
        <p>Residents can scan the QR code or open the link to register.</p>
        <small>
          {data.maxUses - data.useCount} uses left · Expires{" "}
          {expires(data.expiresAt)} Dubai time
        </small>
        <label>
          Registration URL
          <input
            ref={field}
            readOnly
            value={url}
            onFocus={(event) => event.target.select()}
          />
        </label>
        <div className="formActions">
          <button onClick={copy}>Copy link</button>
          <button
            className="outlineAction"
            onClick={async () => {
              if (!navigator.share) {
                await copy();
                return;
              }
              try {
                await navigator.share({
                  title: "Register for Pass It On",
                  url,
                });
              } catch (e) {
                if (!(e instanceof DOMException && e.name === "AbortError"))
                  await copy();
              }
            }}
          >
            Share link
          </button>
          <button
            className="outlineAction"
            disabled={!ready}
            onClick={() => {
              if (!canvas.current) return;
              const link = document.createElement("a");
              link.href = canvas.current.toDataURL("image/png");
              link.download = "community-registration-qr.png";
              link.click();
            }}
          >
            Download QR
          </button>
        </div>
        <a href={url} target="_blank" rel="noreferrer">
          Open resident invitation
        </a>
        <p role="status">{status}</p>
      </div>
    </div>
  );
}
