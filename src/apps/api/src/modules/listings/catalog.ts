import { z } from "zod";
import { activeHold } from "./handover";
import type { PoolClient } from "pg";
export const browse = z
  .object({
    community: z.uuid(),
    audience: z.enum(["community", "global"]).default("community"),
    q: z.string().trim().max(120).default(""),
    category: z.string().max(80).default(""),
    condition: z.enum(["", "Like new", "Good", "Fair"]).default(""),
    price: z.enum(["", "FREE", "FIXED", "NEGOTIABLE"]).default(""),
    min: z
      .string()
      .regex(/^(?:|\d{1,10}(?:\.\d{1,2})?)$/)
      .default(""),
    max: z
      .string()
      .regex(/^(?:|\d{1,10}(?:\.\d{1,2})?)$/)
      .default(""),
    sort: z.enum(["new", "low", "high"]).default("new"),
    page: z.coerce.number().int().min(1).max(100000).default(1),
  })
  .refine((v) => !v.min || !v.max || Number(v.min) <= Number(v.max));
export const productColumns = `l.id,l.title,l.condition,l.description,l.price_amount::text AS price_amount,l.price_type,l.status,l.version,
 l.available_from,l.available_until,l.collect_by,
 EXISTS(SELECT FROM listing_reservations h WHERE h.listing_id=l.id AND h.status='ACTIVE' AND ${activeHold}) AS reserved,
 c.name AS category,(SELECT json_agg(json_build_object('id',f.id,'type',f.content_type) ORDER BY f.position)
 FROM listing_media f WHERE f.listing_id=l.id AND f.version=l.version) AS media`;

// The caller also checks that the listing and its community and category are active.
export const globalMarketplaceAccess = `l.global_marketplace AND EXISTS(
  SELECT FROM community_memberships seller
  JOIN users account ON account.id=seller.user_id AND account.status='ACTIVE'
  WHERE seller.community_id=l.community_id AND seller.user_id=l.seller_id
    AND seller.status='APPROVED'
)`;

export async function catalog(
  db: PoolClient,
  v: z.infer<typeof browse>,
  resident: string | null,
) {
  const sort = {
    new: "l.created_at DESC",
    low: "l.price_amount ASC",
    high: "l.price_amount DESC",
  }[v.sort];
  const from = `FROM listings l JOIN categories c ON c.id=l.category_id AND c.community_id=l.community_id JOIN communities cm ON cm.id=l.community_id WHERE cm.status='ACTIVE' AND c.status='ACTIVE' AND l.status='PUBLISHED'
 AND (CASE WHEN $8::boolean THEN ${globalMarketplaceAccess} ELSE l.community_id=$1 END)
 AND ($2='' OR strpos(lower(l.title||' '||l.description||' '||c.name),lower($2))>0) AND ($3='' OR c.name=$3) AND ($4='' OR l.condition=$4) AND ($5='' OR l.price_type=$5) AND ($6::numeric IS NULL OR l.price_amount >= $6) AND ($7::numeric IS NULL OR l.price_amount <= $7)`;
  const args = [
    v.community,
    v.q,
    v.category,
    v.condition,
    v.price,
    v.min || null,
    v.max || null,
    v.audience === "global",
  ];
  const {
    rows: [count],
  } = await db.query("SELECT count(*)::int AS total " + from, args);
  const rows = await db.query(
    `SELECT ${productColumns},l.community_id<>$1 AS cross_community,
      EXISTS(SELECT FROM saved_listings s WHERE s.listing_id=l.id
      AND s.user_id=$10 AND s.community_id=l.community_id AND s.removed_at IS NULL) AS saved
      ${from} ORDER BY ${sort},l.id LIMIT 24 OFFSET $9`,
    [...args, (v.page - 1) * 24, resident],
  );
  return { items: rows.rows, total: count.total };
}
