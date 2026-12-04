import pg from "pg";
import { readFile, writeFile } from "node:fs/promises";
import { scryptSync, randomBytes } from "node:crypto";
import { localUrl, migrate } from "../src/database/run.mjs";
const url = new URL(await localUrl());
if (url.hostname !== "127.0.0.1" || url.pathname !== "/pio_development")
  throw Error("Preview requires the local development database.");
const category = process.argv[2]?.trim();
if (!category || category.length > 80)
  throw Error("Provide a sample resident category suggestion.");
const credentialsFile = new URL(
  "../.local/sample-logins.json",
  import.meta.url,
);
const types = [
  "SUPER_ADMIN",
  "COMMUNITY_ADMIN",
  "MODERATOR",
  "BROKER_VERIFIER",
  "PRODUCT_VERIFIER",
  "TENANT",
  "OWNER",
  "HOUSEHOLD",
  "PENDING",
];
let accounts;
try {
  accounts = JSON.parse(await readFile(credentialsFile, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  accounts = types.map((role, i) => ({
    role,
    username: i ? "demo." + role.toLowerCase() : "superadmin.passiton",
    password: i ? randomBytes(15).toString("base64url") : "superadmin.passiton",
    phone: "+120255501" + String(60 + i),
  }));
  await writeFile(credentialsFile, JSON.stringify(accounts, null, 2), {
    flag: "wx",
    mode: 0o600,
  });
}
const c = new pg.Client({ connectionString: url.href });
await c.connect();
try {
  await migrate(c);
  await c.query("begin");
  await c.query("select pg_advisory_xact_lock(174029116)");
  const one = async (sql, args) => (await c.query(sql, args)).rows[0];
  const { id: scope } = await one(
    "insert into communities(name,slug) values('Garden Heights','preview-garden-heights') on conflict(slug) do update set slug=excluded.slug returning id",
  );
  const ids = {};
  for (const a of accounts) {
    const salt = randomBytes(16).toString("hex");
    const hash =
      "scrypt-v1$" +
      salt +
      "$" +
      scryptSync(a.password, salt, 64, {
        N: 32768,
        r: 8,
        p: 1,
        maxmem: 67108864,
      }).toString("hex");
    const { id } = await one(
      "insert into users(name,phone,login_name,password_hash,status) values($1,$2,$3,$4,'ACTIVE') on conflict(login_name) where login_name is not null do update set login_name=excluded.login_name returning id",
      [
        a.role === "SUPER_ADMIN"
          ? "Platform Admin"
          : "Demo " + a.role.toLowerCase().replaceAll("_", " "),
        a.phone,
        a.username,
        hash,
      ],
    );
    ids[a.role] = id;
    await c.query(
      "insert into community_memberships(community_id,user_id,resident_type,building,unit,status) values($1,$2,$3,'Garden Heights','Demo',$4) on conflict do nothing",
      [
        scope,
        id,
        ["TENANT", "OWNER", "HOUSEHOLD"].includes(a.role) ? a.role : "TENANT",
        a.role === "PENDING" ? "PENDING" : "APPROVED",
      ],
    );
    if (types.indexOf(a.role) < 5)
      await c.query(
        "insert into user_role_assignments(user_id,role_code,community_id) values($1,$2,$3) on conflict do nothing",
        [id, a.role, a.role === "SUPER_ADMIN" ? null : scope],
      );
  }
  await c.query(
    "insert into user_role_assignments(user_id,role_code,community_id) values($1,'COMMUNITY_ADMIN',$2) on conflict do nothing",
    [ids.SUPER_ADMIN, scope],
  );
  const { id: cat } = await one(
    "insert into categories(community_id,name,normalized_name,status,suggested_by,reviewed_by) values($1,$2,lower($2),'ACTIVE',$3,$4) on conflict(community_id,normalized_name) do update set name=excluded.name returning id",
    [scope, category, ids.TENANT, ids.COMMUNITY_ADMIN],
  );
  const products = JSON.parse(
    await readFile(new URL("../src/seed/demo-listings.json", import.meta.url)),
  );
  for (const [index, p] of products.entries()) {
    const args = [scope, ids.TENANT, p.title];
    if (
      await one(
        "select id from listings where community_id=$1 and seller_id=$2 and title=$3",
        args,
      )
    )
      continue;
    const { id } = await one(
      "insert into listings(community_id,seller_id,title,category_id,description,condition,price_type,price_amount,status,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,'PUBLISHED',now()-$9::int*interval '1 minute') returning id",
      [
        ...args,
        cat,
        "Available for collection in Garden Heights.",
        index % 3 === 1 ? "Like new" : "Good",
        index === 4 ? "FREE" : p.priceType,
        index === 4 ? 0 : p.priceAmount,
        index,
      ],
    );
    await c.query(
      "insert into listing_revisions(listing_id,version,snapshot) select id,version,to_jsonb(l) from listings l where id=$1",
      [id],
    );
    await c.query(
      "insert into listing_media(listing_id,version,bytes,content_type,position) values($1,1,$2,'image/webp',0)",
      [id, await readFile(new URL("../public" + p.photo, import.meta.url))],
    );
    await c.query(
      "insert into moderation_decisions(listing_id,version,actor_id,decision) values($1,1,$2,'APPROVE')",
      [id, ids.COMMUNITY_ADMIN],
    );
  }
  await c.query("commit");
  console.log(
    accounts.length +
      " local logins ready; " +
      products.length +
      " sample listings. Credentials in .local/sample-logins.json",
  );
} catch (e) {
  await c.query("rollback");
  throw e;
} finally {
  await c.end();
}
