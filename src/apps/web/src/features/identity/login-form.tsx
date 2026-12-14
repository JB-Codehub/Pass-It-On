"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { PasswordField } from "./password-field";
import { Feedback } from "../feedback/feedback";
export function LoginForm({
  returnTo,
  notificationReturn,
}: {
  returnTo?: string;
  notificationReturn?: string;
}) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{ phone: string; password: string }>();
  const [message, setMessage] = useState<{
    text: string;
    tone: "error" | "warning";
  }>();
  return (
    <section className="signSpread" aria-labelledby="sign-in-title">
      <figure>
        <Image
          priority
          src="/assets/banners/signin-courtyard.webp"
          alt="Neighbours passing a Pass It On box at a Dubai courtyard gathering"
          fill
          sizes="(max-width: 780px) 90vw, 1100px"
        />
      </figure>
      <div>
        <p className="overline">Resident &amp; staff access</p>
        {returnTo && (
          <Link href={returnTo} className="backLink">
            ← Back to Pass It On
          </Link>
        )}
        <h1 id="sign-in-title">Sign in</h1>
        <p>Enter your resident phone number or staff username.</p>
        <form
          method="post"
          onSubmit={handleSubmit(async (values) => {
            try {
              const r = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values),
              });
              if (!r.ok) {
                setMessage(
                  r.status === 429
                    ? {
                        text: "Too many attempts. Try again later.",
                        tone: "warning",
                      }
                    : {
                        text:
                          r.status >= 500
                            ? "Sign-in is temporarily unavailable. Try again."
                            : "Check your phone number, username, and password.",
                        tone: "error",
                      },
                );
                return;
              }
              const { redirect } = await r.json();
              if (notificationReturn) {
                router.replace(
                  redirect === "/staff-security"
                    ? redirect +
                        "?returnTo=" +
                        encodeURIComponent(notificationReturn)
                    : notificationReturn,
                );
                return;
              }
              router.replace(
                redirect === "/marketplace" && returnTo ? returnTo : redirect,
              );
            } catch {
              setMessage({
                text: "Connection unavailable. Try again.",
                tone: "error",
              });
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
          <button className="signSpreadSubmit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
          <div className="feedbackSlotReserved">
            <Feedback>
              {message?.tone === "error" ? message.text : undefined}
            </Feedback>
            <Feedback tone="warning">
              {message?.tone === "warning" ? message.text : undefined}
            </Feedback>
          </div>
        </form>
      </div>
    </section>
  );
}
