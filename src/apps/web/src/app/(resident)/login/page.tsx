"use client";
import Image from "next/image";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { PasswordField } from "../../../features/identity/password-field";
import { Feedback } from "../../../features/feedback/feedback";
export default function Login() {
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
              router.replace((await r.json()).redirect);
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
          <div className="feedbackSlotReserved">
            <Feedback>
              {message?.tone === "error" ? message.text : undefined}
            </Feedback>
            <Feedback tone="warning">
              {message?.tone === "warning" ? message.text : undefined}
            </Feedback>
          </div>
          <button disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </section>
  );
}
