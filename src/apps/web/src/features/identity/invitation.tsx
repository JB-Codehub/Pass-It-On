import { inspectInvitation } from "./server";
import RegistrationForm from "./registration-form";
export async function Invitation({ token }: { token?: string }) {
  const community = token ? await inspectInvitation(token) : null;
  if (!community || !token)
    return (
      <>
        <h1>Invitation unavailable</h1>
        <p>Open a current invitation from your community administrator.</p>
      </>
    );
  return (
    <>
      <p className="overline">
        {community.staff ? "Staff invitation" : "Resident invitation"}
      </p>
      <h1>
        {community.staff ? "Activate your admin account for" : "Join"}{" "}
        {community.community}
      </h1>
      <p>
        {community.staff
          ? "Use the phone number on your invitation and choose your password."
          : "Register to request access to your community."}
      </p>
      <RegistrationForm staff={community.staff} token={token} />
    </>
  );
}
