"use client";
import {
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import { useState } from "react";
import { safeNotificationReturn } from "../../../features/identity/notification-return";
export default function Device() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [registered, setRegistered] = useState(false);
  const [code, setCode] = useState(""),
    [needs, setNeeds] = useState(false);
  async function verify() {
    setBusy(true);
    setError("");
    try {
      const info = await fetch("/api/v1/staff/device", { cache: "no-store" });
      if (!info.ok) throw Error("Sign in again to verify your device.");
      const { csrf, needsSetupCode } = await info.json();
      if (needsSetupCode && !code) {
        setNeeds(true);
        return;
      }
      const headers = {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrf,
      };
      const r = await fetch("/api/v1/staff/device/options", {
        method: "POST",
        headers,
        body: JSON.stringify({ setupCode: code }),
      });
      if (!r.ok) throw Error("Device setup is unavailable on this site.");
      const { kind, options, id } = await r.json();
      const credential =
        kind === "REGISTER"
          ? await startRegistration({ optionsJSON: options })
          : await startAuthentication({ optionsJSON: options });
      const checked = await fetch("/api/v1/staff/device/verify", {
        method: "POST",
        headers,
        body: JSON.stringify({ id, credential }),
      });
      if (!checked.ok) throw Error("Device verification failed. Try again.");
      if ((await checked.json()).authenticated)
        window.location.replace(
          safeNotificationReturn(
            new URL(location.href).searchParams.get("returnTo"),
          ) ?? "/admin",
        );
      else {
        setRegistered(true);
        setNeeds(false);
        setCode("");
      }
    } catch (e) {
      setError(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "The device request was cancelled or unavailable.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Verify your staff passkey</h1>
      <p>
        {registered
          ? "Passkey enrolled. Verify it to open administration."
          : "Use your device to enroll or verify your staff passkey."}
      </p>
      {needs && (
        <label>
          Private setup code
          <input
            type="password"
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
      )}
      <button disabled={busy} onClick={verify}>
        {registered ? "Verify passkey" : "Continue with passkey"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
