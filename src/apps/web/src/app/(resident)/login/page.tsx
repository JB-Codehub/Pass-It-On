"use client";
import Image from "next/image";
import { useState } from "react";
import { useForm } from "react-hook-form";
export default function Login() {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{ phone: string; password: string }>();
  const [error, setError] = useState(""),
    [visible, setVisible] = useState(false);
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
          <div className="loginPassword">
            <label htmlFor="login-password">Password</label>
            <div className="loginPasswordInput">
              <input
                id="login-password"
                {...register("password")}
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="loginPasswordToggle"
                aria-label={visible ? "Hide password" : "Show password"}
                aria-controls="login-password"
                onClick={() => setVisible((value) => !value)}
              >
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {visible ? (
                    <path d="M3 3l18 18M10 5.2c.6-.1 1.3-.2 2-.2 6 0 10 7 10 7a19 19 0 0 1-3.2 3.8M6.2 6.2A21 21 0 0 0 2 12s4 7 10 7c1.5 0 2.9-.4 4.1-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                  ) : (
                    <>
                      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>
          {error && <p role="alert">{error}</p>}
          <button disabled={isSubmitting}>Sign in</button>
        </form>
      </div>
    </section>
  );
}
