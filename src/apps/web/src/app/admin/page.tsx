import { cookies } from "next/headers";
import { redirect, forbidden } from "next/navigation";
import AdminHome from "../../features/administration/admin-home";
export const dynamic = "force-dynamic";
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ community?: string; view?: string; add?: string }>;
}) {
  const { community, view, add } = await searchParams;
  const cookie = (await cookies()).get("pio_session");
  if (!cookie) redirect("/login");
  const url = new URL(
    "/api/v1/workspace",
    process.env.PIO_API_ORIGIN ?? "http://127.0.0.1:3002",
  );
  url.searchParams.set("mode", "admin");
  if (community) url.searchParams.set("community", community);
  const response = await fetch(url, {
    cache: "no-store",
    headers: { Cookie: "pio_session=" + cookie.value },
  });
  if (response.status === 401) redirect("/login");
  if (response.status === 403) forbidden();
  if (!response.ok) throw Error("Administration unavailable");
  return (
    <AdminHome
      key={(community ?? "") + "-" + (view ?? "")}
      initialTab={
        view
          ? {
              community: "Community",
              admin: "Admin",
              users: "Users",
              providers: "Providers",
              services: "Services",
              announcements: "Announcements",
            }[view]
          : undefined
      }
      initialAdd={add === "1"}
      inspectCommunity={view === "community" && !!community}
      data={await response.json()}
    />
  );
}
