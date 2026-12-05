import { createHash, createHmac } from "node:crypto";

export function invitationShareToken(id: string): string | null {
  const key = process.env.INVITATION_SHARE_KEY;
  if (!key || key.length < 32) return null;
  return createHmac("sha256", key)
    .update("resident-invitation:v1:" + id)
    .digest()
    .subarray(0, 16)
    .toString("base64url");
}
export function invitationTokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
