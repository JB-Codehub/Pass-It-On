import { NotFoundException } from "@nestjs/common";
import type { PoolClient } from "pg";
import { productColumns } from "./catalog";
import { activeSeller } from "./seller-access";

const eligible = `l.status='PUBLISHED' AND c.status='ACTIVE'
  AND (NOT l.staff_sale OR ${activeSeller})
  AND EXISTS (SELECT FROM listing_media m WHERE m.listing_id=l.id AND m.version=l.version AND m.position=0)`;

export async function savedItems(
  db: PoolClient,
  user: string,
  community: string,
  page: number,
) {
  const { rows } = await db.query(
    `SELECT s.listing_id,s.saved_at,to_jsonb(item) AS item
     FROM saved_listings s LEFT JOIN LATERAL (
       SELECT ${productColumns} FROM listings l JOIN categories c ON c.id=l.category_id AND c.community_id=l.community_id
       WHERE l.id=s.listing_id AND l.community_id=s.community_id AND ${eligible}
     ) item ON true
     WHERE s.community_id=$1 AND s.user_id=$2 AND s.removed_at IS NULL
     ORDER BY s.saved_at DESC,s.listing_id LIMIT 25 OFFSET $3`,
    [community, user, (page - 1) * 24],
  );
  return { items: rows.slice(0, 24), hasNext: rows.length > 24 };
}

export async function setSavedItem(
  db: PoolClient,
  user: string,
  command: { communityId: string; listingId: string; saved: boolean },
) {
  const values = [command.communityId, user, command.listingId];
  if (command.saved) {
    const valid = await db.query(
      `SELECT FROM listings l JOIN categories c ON c.id=l.category_id AND c.community_id=l.community_id
       WHERE l.community_id=$1 AND l.id=$2 AND ${eligible} FOR SHARE OF l,c`,
      [command.communityId, command.listingId],
    );
    if (!valid.rowCount)
      throw new NotFoundException("This listing is no longer available.");
    await db.query(
      `INSERT INTO saved_listings(community_id,user_id,listing_id) VALUES($1,$2,$3)
       ON CONFLICT (community_id,user_id,listing_id) DO UPDATE
       SET removed_at=NULL,saved_at=clock_timestamp() WHERE saved_listings.removed_at IS NOT NULL`,
      values,
    );
  } else {
    await db.query(
      `UPDATE saved_listings SET removed_at=clock_timestamp()
       WHERE community_id=$1 AND user_id=$2 AND listing_id=$3 AND removed_at IS NULL`,
      values,
    );
  }
  return command.listingId;
}
