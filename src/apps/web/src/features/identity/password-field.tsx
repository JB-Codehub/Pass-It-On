"use client";
import { useId, useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

export function PasswordField({
  label,
  visibilityName = "password",
  registration,
  autoComplete,
  invalid,
  describedBy,
}: {
  label: string;
  visibilityName?: string;
  registration: UseFormRegisterReturn;
  autoComplete: "current-password" | "new-password";
  invalid?: boolean;
  describedBy?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="passwordField">
      <label htmlFor={id}>{label}</label>
      <div className="passwordFieldInput">
        <input
          id={id}
          {...registration}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          aria-invalid={invalid}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className="passwordFieldToggle"
          aria-label={(visible ? "Hide " : "Show ") + visibilityName}
          aria-controls={id}
          onClick={() => setVisible((v) => !v)}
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
  );
}
