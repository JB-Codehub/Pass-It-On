"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Plus } from "lucide-react";
import { UploadZone, type Upload } from "../listings/portal-media";
import type { Workspace, Send } from "../listings/portal-types";
import { FormDialog } from "./form-dialog";
import { ProfileCard, ProfileFace, ProfileSearch } from "./profile-card";

type Administrator = NonNullable<Workspace["administrators"]>[number];
type Fields = {
  name: string;
  phone: string;
  role: Administrator["role"];
  communityId: string;
};
const labels = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Inactive · Suspended",
  REVOKED: "Inactive · Revoked",
  INVITED: "Inactive · Invited",
  EXPIRED: "Inactive · Invitation unavailable",
};
const phoneNumber = (value: string) => value.replace(/[ ()-]/g, "");

export function CommunityPanel({
  data,
  send,
  initialAdd = false,
}: {
  data: Workspace;
  send: Send;
  initialAdd?: boolean;
}) {
  const communities = data.communities.filter(
    (item) => item.canManage && item.status === "ACTIVE",
  );
  const canAdd = data.platform || communities.length > 0;
  const [open, setOpen] = useState(initialAdd && canAdd);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ message: string; link?: string }>();
  const [decision, setDecision] = useState<{
    person: Administrator;
    status: "ACTIVE" | "SUSPENDED" | "REVOKED";
  }>();
  const [updating, setUpdating] = useState(false);
  const people = (data.administrators ?? []).filter((person) => {
    const scope = data.communities.find(
      (community) => community.id === person.community_id,
    )?.name;
    return [
      person.name,
      person.role.replaceAll("_", " "),
      scope,
      labels[person.status],
    ].some((value) => value?.toLowerCase().includes(query));
  });

  return (
    <section className="administratorDirectory">
      <header className="directoryHeader">
        <h1>Administrators</h1>
        {canAdd && (
          <button type="button" onClick={() => setOpen(true)}>
            <Plus size={18} aria-hidden="true" /> Add admin
          </button>
        )}
      </header>
      <ProfileSearch
        label="Administrator directory"
        placeholder="Search by name, role or status…"
        onSearch={setQuery}
      />
      <p role="status" className="directoryCount">
        {people.length}{" "}
        {people.length === 1 ? "administrator" : "administrators"}
      </p>
      {people.length === 0 ? (
        <p>
          {query
            ? "No administrators match your search."
            : "No administrators in this view."}
        </p>
      ) : (
        <div className="directoryGrid">
          {people.map((person) => (
            <ProfileCard
              key={person.id}
              name={person.name}
              photo={
                person.avatar
                  ? "data:image/webp;base64," + person.avatar
                  : undefined
              }
              status={labels[person.status]}
              active={person.status === "ACTIVE"}
              lastLogin={person.last_login}
              detail={
                person.role === "SUPER_ADMIN"
                  ? "Super Admin · Platform"
                  : "Community Admin"
              }
              action={
                person.role === "COMMUNITY_ADMIN" &&
                !person.self &&
                ["ACTIVE", "SUSPENDED"].includes(person.status) && (
                  <details className="directoryActions">
                    <summary>
                      Manage <span className="sr-only">{person.name}</span>
                    </summary>
                    <button
                      type="button"
                      onClick={() =>
                        setDecision({
                          person,
                          status:
                            person.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                        })
                      }
                    >
                      {person.status === "ACTIVE"
                        ? "Suspend access"
                        : "Reactivate access"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDecision({ person, status: "REVOKED" })}
                    >
                      Revoke access
                    </button>
                  </details>
                )
              }
            />
          ))}
        </div>
      )}
      {open && (
        <AddAdministrator
          data={data}
          send={send}
          communities={communities}
          onClose={() => setOpen(false)}
          onAdded={(next) => {
            setOpen(false);
            setResult(next);
          }}
        />
      )}
      {decision && (
        <FormDialog
          title="Confirm administrator change"
          onClose={() => {
            if (!updating) setDecision(undefined);
          }}
        >
          <p>
            {decision.person.name}’s community administrator access will be{" "}
            {decision.status === "ACTIVE"
              ? "reactivated"
              : decision.status === "SUSPENDED"
                ? "suspended"
                : "revoked"}
            .
          </p>
          <div className="formActions">
            <button
              type="button"
              className="outlineAction"
              disabled={updating}
              onClick={() => setDecision(undefined)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={updating}
              onClick={async () => {
                setUpdating(true);
                try {
                  if (
                    await send({
                      operation: "admin-status",
                      communityId: decision.person.community_id,
                      id: decision.person.id,
                      expectedStatus: decision.person.status,
                      version: decision.person.version,
                      status: decision.status,
                    })
                  ) {
                    setResult({
                      message: decision.person.name + "’s access was updated.",
                    });
                    setDecision(undefined);
                  }
                } finally {
                  setUpdating(false);
                }
              }}
            >
              Confirm change
            </button>
          </div>
        </FormDialog>
      )}
      {result && (
        <div className="directoryToast">
          <p role="status">{result.message}</p>
          {result.link && <a href={result.link}>Open admin activation link</a>}
          <button
            type="button"
            className="outlineAction"
            onClick={() => setResult(undefined)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
    </section>
  );
}

function AddAdministrator({
  data,
  send,
  communities,
  onClose,
  onAdded,
}: {
  data: Workspace;
  send: Send;
  communities: Workspace["communities"];
  onClose: () => void;
  onAdded: (result: { message: string; link?: string }) => void;
}) {
  const {
    register,
    handleSubmit,
    control,
    formState: { isDirty, isSubmitting, errors },
  } = useForm<Fields>({
    defaultValues: {
      name: "",
      phone: "",
      role: communities.length ? "COMMUNITY_ADMIN" : "SUPER_ADMIN",
      communityId:
        communities.find((item) => item.id === data.scope)?.id ??
        communities[0]?.id ??
        "",
    },
  });
  const [photo, setPhoto] = useState<Upload[]>([]);
  const [discard, setDiscard] = useState(false);
  const [failed, setFailed] = useState(false);
  const token = useRef("");
  const role = useWatch({ control, name: "role" });
  const name = useWatch({ control, name: "name" });
  const dirty = isDirty || photo.length > 0;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function close() {
    if (isSubmitting) return;
    if (discard) setDiscard(false);
    else if (dirty) setDiscard(true);
    else onClose();
  }
  return (
    <FormDialog
      title={discard ? "Discard unsaved changes?" : "Add administrator"}
      onClose={close}
      closeOnBackdrop
    >
      {discard ? (
        <>
          <p>The information and photo you entered will be lost.</p>
          <div className="formActions">
            <button
              autoFocus
              className="outlineAction"
              onClick={() => setDiscard(false)}
            >
              Keep editing
            </button>
            <button onClick={onClose}>Discard changes</button>
          </div>
        </>
      ) : (
        <form
          className="directoryForm"
          onSubmit={(event) =>
            void handleSubmit(async (fields) => {
              setFailed(false);
              token.current ||= btoa(
                String.fromCharCode(
                  ...crypto.getRandomValues(new Uint8Array(16)),
                ),
              )
                .replaceAll("+", "-")
                .replaceAll("/", "_")
                .replace(/=+$/, "");
              const digest = await crypto.subtle.digest(
                "SHA-256",
                new TextEncoder().encode(token.current),
              );
              const tokenHash = Array.from(new Uint8Array(digest), (byte) =>
                byte.toString(16).padStart(2, "0"),
              ).join("");
              const result = await send({
                operation: "invite-admin",
                name: fields.name.trim(),
                phone: phoneNumber(fields.phone),
                role: fields.role,
                communityId:
                  fields.role === "COMMUNITY_ADMIN" ? fields.communityId : null,
                tokenHash,
                photo: photo[0]?.url.split(",")[1],
              });
              if (!result) {
                setFailed(true);
                return;
              }
              onAdded({
                message:
                  fields.name.trim() +
                  (result.invitationIssued
                    ? " was added. Share the activation link to finish setup."
                    : " was added as an administrator."),
                link: result.invitationIssued
                  ? location.origin + "/join/" + token.current
                  : undefined,
              });
            })(event)
          }
        >
          <div className="directoryPhoto">
            <div className="avatarFace">
              <ProfileFace name={name} photo={photo[0]?.url} />
              <UploadZone files={photo} onChange={setPhoto} avatar />
            </div>
            <span>
              Profile photo<small>Click or drop an image</small>
            </span>
            {photo.length > 0 && (
              <button
                type="button"
                className="outlineAction"
                onClick={() => setPhoto([])}
              >
                Remove photo
              </button>
            )}
          </div>
          <label>
            Full name
            <input
              autoComplete="name"
              maxLength={100}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "admin-name-error" : undefined}
              {...register("name", {
                validate: (value) =>
                  !!value.trim() || "Enter the administrator’s full name.",
              })}
            />
            {errors.name && (
              <small id="admin-name-error" role="alert">
                {errors.name.message}
              </small>
            )}
          </label>
          <label>
            Phone with country code
            <input
              type="tel"
              autoComplete="tel"
              maxLength={40}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? "admin-phone-error" : undefined}
              {...register("phone", {
                validate: (value) =>
                  /^\+[1-9]\d{7,14}$/.test(phoneNumber(value)) ||
                  "Enter an international phone number, including the country code.",
              })}
            />
            {errors.phone && (
              <small id="admin-phone-error" role="alert">
                {errors.phone.message}
              </small>
            )}
          </label>
          <label>
            Role
            <select aria-label="Role" {...register("role")}>
              {communities.length > 0 && (
                <option value="COMMUNITY_ADMIN">Community Admin</option>
              )}
              {data.platform && (
                <option value="SUPER_ADMIN">Super Admin</option>
              )}
            </select>
          </label>
          {role === "COMMUNITY_ADMIN" && (
            <label>
              Community
              <select
                aria-label="Community"
                {...register("communityId", {
                  validate: (value, all) =>
                    all.role !== "COMMUNITY_ADMIN" ||
                    communities.some((item) => item.id === value) ||
                    "Choose an active community.",
                })}
              >
                {communities.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              {errors.communityId && (
                <small role="alert">{errors.communityId.message}</small>
              )}
            </label>
          )}
          {failed && (
            <p role="alert">
              The administrator could not be added. Check the details and try
              again.
            </p>
          )}
          <div className="formActions">
            <button
              type="button"
              className="outlineAction"
              onClick={close}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Adding…" : "Add administrator"}
            </button>
          </div>
        </form>
      )}
    </FormDialog>
  );
}
