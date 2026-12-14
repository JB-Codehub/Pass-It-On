import { NotFoundException } from "@nestjs/common";
import type { Pool, PoolClient } from "pg";
import { z } from "zod";

export const kindSchema = z.enum([
  "announcement",
  "chat",
  "appointments",
  "reservations",
  "listing",
  "membership",
  "transaction",
  "escalation",
]);
export const historyQuery = z
  .object({
    tab: z.enum(["all", "read", "unread"]).default("all"),
    kind: kindSchema.optional(),
    before: z.iso.datetime().optional(),
    beforeId: z.uuid().optional(),
  })
  .refine((query) => !!query.before === !!query.beforeId);

export const notificationEligible = `EXISTS(SELECT FROM communities c JOIN users u ON u.id=e.user_id AND u.status='ACTIVE'
 WHERE c.id=e.community_id AND c.status='ACTIVE' AND (
   EXISTS(SELECT FROM community_memberships m WHERE m.user_id=e.user_id AND m.community_id=c.id AND m.status='APPROVED')
   OR EXISTS(SELECT FROM user_role_assignments r WHERE r.user_id=e.user_id AND r.revoked_at IS NULL AND r.suspended_at IS NULL
      AND (r.role_code='SUPER_ADMIN' OR (r.role_code='COMMUNITY_ADMIN' AND r.community_id=c.id)))
 ))`;
export const notificationPreference = `COALESCE((SELECT CASE e.kind WHEN 'announcement' THEN p.announcements
 WHEN 'chat' THEN p.chat WHEN 'appointments' THEN p.appointments WHEN 'reservations' THEN p.reservations ELSE true END
 FROM notification_preferences p WHERE p.user_id=e.user_id),true)`;

export async function notifications(
  db: PoolClient,
  community: string | null,
  user: string,
  query = historyQuery.parse({}),
  session?: string,
) {
  const scope = `e.user_id=$1 AND ($2::uuid IS NULL OR e.community_id=$2) AND e.deleted_at IS NULL AND ${notificationEligible} AND ${notificationPreference}`;
  const { rows } = await db.query(
    `SELECT e.id,e.kind,e.created_at AS occurred_at,to_char(e.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_at,e.target,e.community_id,e.read_at IS NOT NULL AS read,
     CASE e.kind WHEN 'announcement' THEN COALESCE(a.title,'Community announcement')
      WHEN 'chat' THEN 'New chat message' WHEN 'appointments' THEN CASE WHEN e.reminder_for IS NULL THEN 'Appointment update' ELSE 'Upcoming appointment' END
      WHEN 'reservations' THEN 'Reservation update' WHEN 'listing' THEN CASE WHEN e.event_key LIKE 'listing-rejected:%' THEN 'Listing needs changes' ELSE 'Listing published' END
      WHEN 'membership' THEN 'Community membership approved' WHEN 'transaction' THEN CASE WHEN e.event_key LIKE 'transaction-completed:%' THEN 'Handover completed' ELSE 'Handover update' END
      WHEN 'escalation' THEN 'Handover dispute needs review' END AS title
     FROM notification_events e LEFT JOIN announcements a ON e.kind='announcement' AND e.target=a.id AND a.community_id=e.community_id
     WHERE ${scope}
      AND ($3::text IS NULL OR e.kind=$3)
      AND ($4='all' OR (e.read_at IS NOT NULL)=($4='read'))
      AND ($5::timestamptz IS NULL OR (e.created_at,e.id)<($5::timestamptz,$6::uuid))
     ORDER BY e.created_at DESC,e.id DESC LIMIT 51`,
    [
      user,
      community,
      query.kind ?? null,
      query.tab,
      query.before ?? null,
      query.beforeId ?? null,
    ],
  );
  const {
    rows: [counts],
  } = await db.query(
    `SELECT count(*)::integer AS unread FROM notification_events e WHERE ${scope} AND e.read_at IS NULL`,
    [user, community],
  );
  const {
    rows: [preferences],
  } = await db.query(
    "SELECT announcements,chat,appointments,reservations FROM notification_preferences WHERE user_id=$1",
    [user],
  );
  const { rows: devices } = await db.query(
    `SELECT p.id,p.created_at,p.session_id=$2 AS current FROM push_subscriptions p JOIN sessions s ON s.id=p.session_id
     WHERE p.user_id=$1 AND p.disabled_at IS NULL AND s.revoked_at IS NULL AND s.expires_at>now() ORDER BY p.created_at DESC LIMIT 20`,
    [user, session ?? null],
  );
  const items = rows.slice(0, 50);
  return {
    items,
    unread: counts.unread,
    hasMore: rows.length > 50,
    devices,
    preferences: preferences ?? {
      announcements: true,
      chat: true,
      appointments: true,
      reservations: true,
    },
  };
}

export async function markNotification(
  db: PoolClient,
  community: string,
  user: string,
  id: string | null,
  kind: string | null,
  action = "read",
) {
  const result = await db.query(
    `UPDATE notification_events e SET read_at=CASE WHEN $5='unread' THEN NULL WHEN $5 IN ('read','read-all') THEN COALESCE(read_at,clock_timestamp()) ELSE read_at END,
        deleted_at=CASE WHEN $5='delete' THEN COALESCE(deleted_at,clock_timestamp()) ELSE deleted_at END
      WHERE e.community_id=$1 AND e.user_id=$2 AND ($3::uuid IS NULL OR e.id=$3) AND ($4::text IS NULL OR e.kind=$4)
        AND ($5='delete' OR e.deleted_at IS NULL) AND ($5<>'read-all' OR e.read_at IS NULL) AND ${notificationEligible}`,
    [community, user, id, kind, action],
  );
  if (!result.rowCount && action !== "read-all")
    throw new NotFoundException("Notification unavailable.");
}

export async function notifyConversation(
  db: PoolClient,
  conversationId: string,
  sender: string,
  kind: string,
) {
  await db.query(
    `INSERT INTO notification_events(community_id,user_id,kind,target)
     SELECT community_id,CASE WHEN buyer_id=$2 THEN seller_id ELSE buyer_id END,$3,id
     FROM listing_conversations WHERE id=$1 AND $2 IN(buyer_id,seller_id)`,
    [conversationId, sender, kind],
  );
}

export async function notifyListing(db: PoolClient, id: string) {
  await db.query(
    `INSERT INTO notification_events(community_id,user_id,kind,target,event_key)
      SELECT community_id,seller_id,'listing',id,CASE WHEN status='REJECTED' THEN 'listing-rejected:' ELSE 'listing-published:' END||id||':'||version
      FROM listings WHERE id=$1 AND status IN ('PUBLISHED','REJECTED') ON CONFLICT DO NOTHING`,
    [id],
  );
}

export async function notifyAnnouncement(db: Pool | PoolClient, id?: string) {
  await db.query(
    `INSERT INTO notification_events (community_id,user_id,kind,target,event_key)
      SELECT a.community_id,m.user_id,'announcement',a.id,'announcement:'||a.id
      FROM announcements a JOIN community_memberships m ON m.community_id=a.community_id AND m.status='APPROVED'
      JOIN communities c ON c.id=a.community_id AND c.status='ACTIVE'
      WHERE a.notify AND a.status='PUBLISHED' AND a.starts_at<=clock_timestamp()
        AND (a.expires_at IS NULL OR a.expires_at>clock_timestamp())
        AND (CASE WHEN $1::uuid IS NULL THEN a.starts_at>=now()-interval '2 days' ELSE a.id=$1 END)
        AND m.created_at<=GREATEST(a.starts_at,a.created_at)
      ON CONFLICT DO NOTHING`,
    [id ?? null],
  );
}
