import { cookies } from "next/headers";
const api = process.env.PIO_API_ORIGIN ?? "http://127.0.0.1:3002";
export async function inspectInvitation(token: string) {
  const response = await fetch(api + "/api/v1/auth/invitation", {
    method: "POST",
    body: JSON.stringify({ token }),
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (response.status === 410) return null;
  if (!response.ok) throw new Error("Invitation check unavailable");
  return (await response.json()) as { community: string; staff?: boolean };
}
export async function currentMember(access = false) {
  const session = (await cookies()).get("pio_session")?.value;
  return fetch(api + "/api/v1/auth/" + (access ? "marketplace-access" : "me"), {
    cache: "no-store",
    headers: { cookie: "pio_session=" + (session ?? "") },
  });
}
