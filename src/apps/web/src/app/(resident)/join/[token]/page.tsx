import { Invitation } from "../../../../features/identity/invitation";
export const dynamic = "force-dynamic";
export default async function Join({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return <Invitation token={(await params).token} />;
}
