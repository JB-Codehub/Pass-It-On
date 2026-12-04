import type { PoolClient } from "pg";
const items = `
 SELECT id,'announcement' AS kind,title,starts_at AS occurred_at,id AS target FROM announcements
 WHERE community_id=$1 AND status='PUBLISHED' AND notify AND starts_at<=now() AND (expires_at IS NULL OR expires_at>now())
  AND COALESCE((SELECT announcements FROM notification_preferences WHERE user_id=$2),true)
 UNION ALL
 SELECT e.id,e.kind,CASE e.kind WHEN 'chat' THEN 'New chat message' WHEN 'appointments' THEN 'Appointment update' ELSE 'Reservation update' END,e.created_at,e.target
 FROM notification_events e LEFT JOIN notification_preferences p ON p.user_id=e.user_id
 WHERE e.community_id=$1 AND e.user_id=$2 AND COALESCE(CASE e.kind WHEN 'chat' THEN p.chat WHEN 'appointments' THEN p.appointments ELSE p.reservations END,true)`;
export async function notifications(
  db: PoolClient,
  community: string,
  user: string,
) {
  const { rows } = await db.query(
    `SELECT i.*,r.read_at IS NOT NULL AS read FROM (${items}) i
 LEFT JOIN notification_reads r ON r.user_id=$2 AND r.event_id=i.id AND r.kind=i.kind ORDER BY occurred_at DESC,id LIMIT 100`,
    [community, user],
  );
  const {
    rows: [preferences],
  } = await db.query(
    "SELECT announcements,chat,appointments,reservations FROM notification_preferences WHERE user_id=$1",
    [user],
  );
  return {
    items: rows,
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
  id: string,
  kind: string,
) {
  const result = await db.query(
    `INSERT INTO notification_reads(user_id,event_id,kind)
 SELECT $2,id,kind FROM (${items}) i WHERE i.id=$3 AND i.kind=$4 ON CONFLICT DO NOTHING`,
    [community, user, id, kind],
  );
  return result.rowCount;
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
