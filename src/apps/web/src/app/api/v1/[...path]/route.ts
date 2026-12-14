import { NextRequest } from "next/server";
const routes = new Set([
  "auth/login",
  "auth/register",
  "auth/me",
  "profile",
  "conversations",
  "notifications",
  "notifications/device",
  "favorites",
  "staff/device",
  "staff/device/options",
  "staff/device/verify",
  "workspace",
  "catalog",
  "auth/logout",
]);
async function forward(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const path = (await ctx.params).path.join("/");
  if (
    !routes.has(path) &&
    !(
      req.method === "GET" &&
      (/^media\/[a-f0-9-]{36}$/.test(path) ||
        /^invitations\/[a-f0-9-]{36}\/share$/.test(path))
    )
  )
    return new Response(null, { status: 404 });
  const headers = new Headers();
  for (const key of [
    "range",
    "cookie",
    "origin",
    "content-type",
    "idempotency-key",
    "x-csrf-token",
  ]) {
    const value = req.headers.get(key);
    if (value) headers.set(key, value);
  }
  const response = await fetch(
    (process.env.PIO_API_ORIGIN ?? "http://127.0.0.1:3002") +
      "/api/v1/" +
      path +
      req.nextUrl.search,
    {
      method: req.method,
      headers,
      cache: "no-store",
      body: req.method === "POST" ? await req.text() : undefined,
    },
  );
  const outgoing = new Headers({
    "Cache-Control": "private, no-store",
    "Content-Type": "application/json",
  });
  for (const k of [
    "Content-Type",
    "Content-Range",
    "Accept-Ranges",
    "X-Content-Type-Options",
  ]) {
    const v = response.headers.get(k);
    if (v) outgoing.set(k, v);
  }
  const cookie = response.headers.get("set-cookie");
  if (cookie) outgoing.set("set-cookie", cookie);
  return new Response(response.body, {
    status: response.status,
    headers: outgoing,
  });
}
export const GET = forward,
  POST = forward;
