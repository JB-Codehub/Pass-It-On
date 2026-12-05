"use client";
import Image from "next/image";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { PasswordField } from "../../../features/identity/password-field";
export default function Login() {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{ phone: string; password: string }>();
  const [error, setError] = useState("");
  return (
    <section className="signSpread">
      <Image
        priority
        src="/assets/banners/community-sharing.webp"
        alt="Neighbours in the community garden"
        width={780}
        height={750}
      />
      <div>
        <p className="overline">Resident &amp; staff access</p>
        <h1>Sign in</h1>
        <p>Enter your resident phone number or staff username.</p>
        <form
          method="post"
          onSubmit={handleSubmit(async (values) => {
            setError("");
            try {
              const r = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values),
              });
              if (!r.ok) {
                setError(
                  r.status === 429
                    ? "Too many attempts. Try again later."
                    : "Check your phone number and password.",
                );
                return;
              }
              window.location.replace((await r.json()).redirect);
            } catch {
              setError("Connection unavailable. Try again.");
            }
          })}
        >
          <label>
            Phone number or username
            <input
              {...register("phone")}
              type="text"
              autoComplete="username"
              required
            />
          </label>
          <PasswordField
            label="Password"
            registration={register("password")}
            autoComplete="current-password"
          />
          {error && <p role="alert">{error}</p>}
          <button disabled={isSubmitting}>Sign in</button>
        </form>
      </div>
    </section>
  );
}
