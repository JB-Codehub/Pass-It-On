import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import AdminHome from "../../features/administration/admin-home";

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export default async function Notifications({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  const { open } = await searchParams;
  const valid = typeof open === "string" && uuid.test(open);
  const back = valid ? "/notifications?open=" + open : "/notifications";
  const signIn = "/login?returnTo=" + encodeURIComponent(back);
  const session = (await cookies()).get("pio_session");
  if (!session) redirect(signIn);
  const api = process.env.PIO_API_ORIGIN ?? "http://127.0.0.1:3002";
  const request = (path: string) =>
    fetch(api + path, {
      cache: "no-store",
      headers: { Cookie: "pio_session=" + session.value },
    });
  const lookup = valid
    ? await request("/api/v1/notifications?open=" + open)
    : null;
  if (lookup?.status === 401) redirect(signIn);
  if (lookup && !lookup.ok && lookup.status !== 403 && lookup.status !== 404)
    return (
      <main className="portal">
        <h1>Notifications unavailable</h1>
        <Link href={back}>Retry</Link>
      </main>
    );
  const resolved = lookup?.ok ? await lookup.json() : null;
  let staff = resolved?.staff ?? false;
  const append = resolved
    ? "&community=" + encodeURIComponent(resolved.event.community_id)
    : "";
  let workspace = await request(
    "/api/v1/workspace?mode=" + (staff ? "admin" : "resident") + append,
  );
  if (workspace.status === 403 && !staff && !resolved) {
    staff = true;
    workspace = await request("/api/v1/workspace?mode=admin");
  }
  if (workspace.status === 401) redirect(signIn);
  if (!workspace.ok)
    return (
      <main className="portal">
        <h1>Notifications unavailable</h1>
        <Link href="/pending">Check your membership</Link>
      </main>
    );
  return (
    <AdminHome
      data={await workspace.json()}
      resident={!staff}
      initialTab="Notifications"
      initialNotification={resolved?.event}
      notificationUnavailable={!!open && !resolved}
    />
  );
}
