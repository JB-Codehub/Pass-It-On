import { Invitation } from "../../../features/identity/invitation";
export default async function Register({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return <Invitation token={(await searchParams).token} />;
}
