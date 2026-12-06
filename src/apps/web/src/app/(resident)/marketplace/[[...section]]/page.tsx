import { cookies } from "next/headers";
import { forbidden, unauthorized } from "next/navigation";
import AdminHome from "../../../../features/administration/admin-home";
export default async function Marketplace({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const section = (await params).section?.[0];
  const token = (await cookies()).get("pio_session")?.value;
  if (!token) unauthorized();
  const response = await fetch(
    (process.env.PIO_API_ORIGIN ?? "http://127.0.0.1:3002") +
      "/api/v1/workspace?mode=resident",
    { cache: "no-store", headers: { cookie: "pio_session=" + token } },
  );
  if (response.status === 401) unauthorized();
  if (response.status === 403) forbidden();
  if (!response.ok) throw new Error("Community unavailable");
  return (
    <AdminHome
      data={await response.json()}
      initialTab={
        section === "home"
          ? "Home"
          : section === "my-posts"
            ? "Post & Sell"
            : section === "saved"
              ? "Saved items"
              : "Marketplace"
      }
      resident
    />
  );
}
