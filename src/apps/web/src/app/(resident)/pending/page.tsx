import { currentMember } from "../../../features/identity/server";
import { redirect, unauthorized } from "next/navigation";
const labels: Record<string, string> = {
  PENDING: "Pending approval",
  APPROVED: "Membership approved",
  REJECTED: "Membership declined",
  SUSPENDED: "Membership suspended",
  LEFT: "Membership ended",
};
export default async function Pending() {
  const response = await currentMember();
  if (response.status === 401) unauthorized();
  if (!response.ok) throw new Error("Membership check unavailable");
  const member = await response.json();
  if (member.status === "APPROVED" && member.communityStatus === "ACTIVE")
    redirect("/marketplace");
  return (
    <>
      <p className="overline">{member.community}</p>
      <h1>{labels[member.status] ?? "Membership status"}</h1>
      <p>
        {member.status === "PENDING"
          ? "Your application is with your community administrator. You can return here to check its status."
          : "Contact your community administrator for membership details."}
      </p>
    </>
  );
}
