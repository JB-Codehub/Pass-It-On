import { ConflictException, NotFoundException } from "@nestjs/common";
import { z } from "zod";
import type { PoolClient } from "pg";

const localTime = z.string().regex(/^(?:|\d{4}-\d{2}-\d{2}T\d{2}:\d{2})$/);
export const composeSave = z.strictObject({
  operation: z.literal("save-compose-draft"),
  communityId: z.uuid(),
  id: z.uuid(),
  version: z.number().int().min(0),
  listingId: z.uuid().optional(),
  listingVersion: z.number().int().positive().optional(),
  fields: z.strictObject({
    title: z.string().max(120),
    description: z.string().max(2000),
    categoryId: z.union([z.literal(""), z.uuid()]),
    condition: z.enum(["Like new", "Good", "Fair"]),
    priceType: z.enum(["FREE", "FIXED", "NEGOTIABLE"]),
    amount: z.string().max(32),
    availableFrom: localTime,
    availableUntil: localTime,
    collectBy: localTime,
    globalMarketplace: z.boolean().default(false),
  }),
  media: z
    .array(
      z.strictObject({
        name: z.string().max(255),
        kind: z.enum(["image", "video"]),
        url: z
          .string()
          .max(8400064)
          .regex(
            /^data:(?:image\/(?:png|webp|jpeg)|video\/mp4);base64,[A-Za-z0-9+/]+={0,2}$/,
          ),
      }),
    )
    .max(8)
    .optional(),
});

export async function saveComposeDraft(
  db: PoolClient,
  owner: string,
  cmd: z.infer<typeof composeSave>,
) {
  const result = await db.query(
    `INSERT INTO listing_compose_drafts(id,community_id,owner_id,listing_id,listing_version,fields,media)
     SELECT $1,$2,$3,$4,$5,$6,COALESCE($7,'[]'::jsonb)
     WHERE $8=0 AND ($4::uuid IS NULL OR EXISTS(
       SELECT FROM listings WHERE id=$4 AND community_id=$2 AND seller_id=$3 AND version=$5 AND status IN ('DRAFT','PUBLISHED')))
     ON CONFLICT (id) DO NOTHING`,
    [
      cmd.id,
      cmd.communityId,
      owner,
      cmd.listingId ?? null,
      cmd.listingVersion ?? null,
      cmd.fields,
      cmd.media === undefined ? null : JSON.stringify(cmd.media),
      cmd.version,
    ],
  );
  if (result.rowCount) return cmd.id;
  const update = await db.query(
    `UPDATE listing_compose_drafts SET fields=$5,media=COALESCE($6,media),version=version+1,updated_at=clock_timestamp()
     WHERE id=$1 AND community_id=$2 AND owner_id=$3 AND version=$4 AND archived_at IS NULL
       AND listing_id IS NOT DISTINCT FROM $7::uuid AND listing_version IS NOT DISTINCT FROM $8::integer`,
    [
      cmd.id,
      cmd.communityId,
      owner,
      cmd.version,
      cmd.fields,
      cmd.media === undefined ? null : JSON.stringify(cmd.media),
      cmd.listingId ?? null,
      cmd.listingVersion ?? null,
    ],
  );
  if (!update.rowCount)
    throw new ConflictException(
      "This draft changed in another session. Reopen it from My posts.",
    );
  return cmd.id;
}

export async function archiveComposeDraft(
  db: PoolClient,
  owner: string,
  community: string,
  id: string,
  version: number,
  original?: { id: string; version: number } | null,
) {
  const result = await db.query(
    `UPDATE listing_compose_drafts SET archived_at=clock_timestamp(),media='[]',version=version+1
     WHERE id=$1 AND community_id=$2 AND owner_id=$3 AND version=$4 AND archived_at IS NULL
       AND (NOT $5::boolean OR (listing_id IS NOT DISTINCT FROM $6::uuid AND listing_version IS NOT DISTINCT FROM $7::integer))`,
    [
      id,
      community,
      owner,
      version,
      original !== undefined,
      original?.id ?? null,
      original?.version ?? null,
    ],
  );
  if (!result.rowCount)
    throw new ConflictException(
      "This draft changed in another session. Reopen it from My posts.",
    );
  return id;
}

export async function composeDraftDetails(
  db: PoolClient,
  owner: string,
  community: string,
  id: string,
) {
  const {
    rows: [draft],
  } = await db.query(
    "SELECT id,version,listing_id,listing_version,fields,media FROM listing_compose_drafts WHERE id=$1 AND community_id=$2 AND owner_id=$3 AND archived_at IS NULL",
    [id, community, owner],
  );
  if (!draft) throw new NotFoundException("Draft unavailable.");
  return draft;
}
