import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ProfileForm } from "../../../features/identity/profile-form";

export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const cookie = (await cookies()).get("pio_session");
  if (!cookie) redirect("/login");
  const response = await fetch(
    (process.env.PIO_API_ORIGIN ?? "http://127.0.0.1:3002") + "/api/v1/profile",
    {
      cache: "no-store",
      headers: { Cookie: "pio_session=" + cookie.value },
    },
  );
  if (response.status === 401) redirect("/login");
  if (!response.ok) throw Error("Unable to load your profile.");
  const { from } = await searchParams;
  return (
    <ProfileForm
      initial={await response.json()}
      back={from === "admin" ? "/admin" : "/marketplace"}
    />
  );
}
