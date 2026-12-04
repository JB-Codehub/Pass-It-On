import { randomBytes, createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import pg from "pg";
import { localUrl } from "../src/database/run.mjs";
export async function issueInvite(client, communityId) {
  const token = randomBytes(32).toString("base64url");
  const result = await client.query(
    `INSERT INTO invitations(community_id,kind,token_hash,expires_at)
 SELECT id,'RESIDENT',$2,clock_timestamp()+interval '1 day' FROM communities WHERE id=$1 AND status='ACTIVE'`,
    [communityId, createHash("sha256").update(token).digest("hex")],
  );
  if (!result.rowCount) throw new Error("An active community is required");
  return token;
}
import { pathToFileURL } from "node:url";
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const client = new pg.Client({ connectionString: await localUrl() });
  await client.connect();
  try {
    const {
      rows: [community],
    } = await client.query(
      "SELECT id FROM communities WHERE slug='garden-heights-demo'",
    );
    const token = await issueInvite(client, community.id);
    const href = "http://127.0.0.1:3000/join/" + token;
    await writeFile(
      new URL("../.local/resident-invitation.html", import.meta.url),
      '<meta name="referrer" content="no-referrer"><a href="' +
        href +
        '">Register with your local Garden Heights invitation</a>',
      { mode: 0o600 },
    );
    console.log(
      "Open .local/resident-invitation.html to use the one-day local invitation.",
    );
  } finally {
    await client.end();
  }
}
