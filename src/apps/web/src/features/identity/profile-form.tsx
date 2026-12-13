"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Feedback } from "../feedback/feedback";
import { ProfileFace } from "../administration/profile-card";
import { UploadZone, type Upload } from "../listings/portal-media";
import { PasswordField } from "./password-field";

type Profile = {
  name: string;
  phone: string;
  avatar: string | null;
  version: number;
  csrf: string;
};
const fields = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100),
  current: z.string().max(128),
  next: z.string().max(128),
  confirmation: z.string().max(128),
});
const passwords = fields
  .pick({ current: true, next: true, confirmation: true })
  .refine((value) => value.current.length > 0, {
    path: ["current"],
    message: "Enter your current password.",
  })
  .refine((value) => value.next.length >= 12 && value.next !== value.current, {
    path: ["next"],
    message: "Choose a different password with at least 12 characters.",
  })
  .refine((value) => value.next === value.confirmation, {
    path: ["confirmation"],
    message: "Passwords must match.",
  });
type Fields = z.infer<typeof fields>;

export function ProfileForm({
  initial,
  back,
}: {
  initial: Profile;
  back: string;
}) {
  const [profile, setProfile] = useState(initial);
  const [photo, setPhoto] = useState<Upload[]>([]);
  const [remove, setRemove] = useState(false);
  const [changePassword, setChangePassword] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    resetField,
    setError: fieldError,
    formState: { isSubmitting, errors },
  } = useForm<Fields>({
    defaultValues: {
      name: initial.name,
      current: "",
      next: "",
      confirmation: "",
    },
  });
  function validate(error: z.ZodError) {
    for (const issue of error.issues) {
      const key = issue.path[0];
      if (
        key === "name" ||
        key === "current" ||
        key === "next" ||
        key === "confirmation"
      )
        fieldError(key, { message: issue.message }, { shouldFocus: true });
    }
  }
  async function save(values: Fields) {
    setSuccess("");
    setError("");
    const basic = fields.safeParse(values);
    if (!basic.success) {
      validate(basic.error);
      return;
    }
    const password = changePassword
      ? passwords.safeParse(basic.data)
      : undefined;
    if (password && !password.success) {
      validate(password.error);
      return;
    }
    try {
      const response = await fetch("/api/v1/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": profile.csrf,
        },
        body: JSON.stringify({
          name: basic.data.name,
          version: profile.version,
          photo: photo[0]?.url.split(",")[1] ?? (remove ? null : undefined),
          passwordChange: password?.data,
        }),
      });
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        setError(
          typeof problem?.message === "string" && response.status < 500
            ? problem.message
            : "Your profile could not be saved. Try again.",
        );
        return;
      }
      const saved: Profile = await response.json();
      setProfile(saved);
      setPhoto([]);
      setRemove(false);
      setChangePassword(false);
      reset({ name: saved.name, current: "", next: "", confirmation: "" });
      setSuccess(
        password
          ? "Profile saved. Your other sessions were signed out."
          : "Profile saved.",
      );
    } catch {
      setError(
        "Connection unavailable. Your changes are still here. Try again.",
      );
    }
  }
  const avatar =
    photo[0]?.url ??
    (!remove && profile.avatar
      ? "data:image/webp;base64," + profile.avatar
      : null);
  return (
    <section className="accountProfile">
      <Link className="backLink" href={back} prefetch={false}>
        ← {back === "/admin" ? "Back to Admin" : "Back to Marketplace"}
      </Link>
      <h1>My profile</h1>
      <form onSubmit={handleSubmit(save)}>
        <fieldset disabled={isSubmitting} className="accountProfileFields">
          <legend>Personal details</legend>
          <div className="accountPhoto">
            <div className="avatarFace">
              <ProfileFace name={profile.name} photo={avatar} />
              <UploadZone
                files={photo}
                onChange={(files) => {
                  setPhoto(files);
                  setRemove(false);
                }}
                avatar
              />
            </div>
            {avatar && (
              <button
                type="button"
                className="outlineAction"
                onClick={() => {
                  setPhoto([]);
                  setRemove(true);
                }}
              >
                Remove photo
              </button>
            )}
          </div>
          <label>
            Full name
            <input
              {...register("name")}
              maxLength={100}
              autoComplete="name"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "profile-name-error" : undefined}
            />
          </label>
          {errors.name && (
            <p id="profile-name-error" role="alert">
              {errors.name.message}
            </p>
          )}
          <p>
            <strong>Phone number</strong>
            <br />
            {profile.phone}
          </p>
          <label className="accountPasswordChoice">
            <input
              type="checkbox"
              checked={changePassword}
              onChange={(event) => {
                setChangePassword(event.target.checked);
                if (!event.target.checked) {
                  resetField("current");
                  resetField("next");
                  resetField("confirmation");
                }
              }}
            />
            Change password
          </label>
          {changePassword && (
            <>
              <PasswordField
                label="Current password"
                registration={register("current")}
                autoComplete="current-password"
                invalid={!!errors.current}
                visibilityName="current password"
                describedBy={
                  errors.current ? "profile-current-error" : undefined
                }
              />
              {errors.current && (
                <p id="profile-current-error" role="alert">
                  {errors.current.message}
                </p>
              )}
              <PasswordField
                label="New password"
                registration={register("next")}
                autoComplete="new-password"
                invalid={!!errors.next}
                visibilityName="new password"
                describedBy={errors.next ? "profile-next-error" : undefined}
              />
              {errors.next && (
                <p id="profile-next-error" role="alert">
                  {errors.next.message}
                </p>
              )}
              <PasswordField
                label="Confirm password"
                registration={register("confirmation")}
                autoComplete="new-password"
                invalid={!!errors.confirmation}
                visibilityName="password confirmation"
                describedBy={
                  errors.confirmation ? "profile-confirmation-error" : undefined
                }
              />
              {errors.confirmation && (
                <p id="profile-confirmation-error" role="alert">
                  {errors.confirmation.message}
                </p>
              )}
            </>
          )}
        </fieldset>
        <Feedback>{error}</Feedback>
        {success && <p role="status">{success}</p>}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save changes"}
        </button>
      </form>
    </section>
  );
}
