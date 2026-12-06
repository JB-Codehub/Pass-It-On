import { ConflictException, ForbiddenException } from "@nestjs/common";
import type { PoolClient } from "pg";
import { activeHold, protectedHold } from "./handover";
import type { Coordination } from "./coordination.schema";

export async function openDispute(
  db: PoolClient,
  user: string,
  version: number,
  cmd: Extract<Coordination, { operation: "open-handover-dispute" }>,
) {
  const inserted = await db.query(
    `INSERT INTO listing_deal_disputes(reservation_id,opened_by,reason,description,last_message_id)
     SELECT h.id,$3,$4,$5,(SELECT max(id) FROM listing_messages WHERE conversation_id=h.conversation_id)
     FROM listing_reservations h
     WHERE h.id=$1 AND h.conversation_id=$2 AND h.status='ACTIVE' AND h.listing_version=$6
       AND ${activeHold} AND ($4<>'CASH' OR h.amount>0)
     ON CONFLICT DO NOTHING`,
    [
      cmd.reservationId,
      cmd.conversationId,
      user,
      cmd.reason,
      cmd.description,
      version,
    ],
  );
  if (!inserted.rowCount)
    throw new ConflictException("This reservation cannot be disputed.");
  return cmd.conversationId;
}

export async function reportMissedPickup(
  db: PoolClient,
  user: string,
  cmd: Extract<Coordination, { operation: "report-missed-appointment" }>,
) {
  const {
    rows: [appointment],
  } = await db.query(
    `UPDATE listing_appointments a
     SET status='NO_SHOW',no_show_reported_by=$3,no_show_reported_at=clock_timestamp()
     WHERE a.id=$1 AND a.conversation_id=$2 AND a.kind='PICKUP'
       AND a.status='CONFIRMED' AND a.ends_at<=clock_timestamp()
       AND NOT EXISTS (SELECT FROM listing_reservations h
         WHERE h.conversation_id=a.conversation_id
           AND (h.id=a.reservation_id OR a.reservation_id IS NULL)
           AND (h.status='COMPLETED' OR (h.status='ACTIVE' AND ${protectedHold})))
     RETURNING a.reservation_id`,
    [cmd.appointmentId, cmd.conversationId, user],
  );
  if (!appointment)
    throw new ConflictException(
      "A missed pickup can only be reported after it ends and while there is no handover claim or dispute.",
    );

  await db.query(
    "UPDATE listing_appointment_changes SET status='CANCELLED' WHERE appointment_id=$1 AND status='PENDING'",
    [cmd.appointmentId],
  );
  const released = await db.query(
    `UPDATE listing_reservations h SET status='NO_SHOW'
     WHERE h.id=$1 AND h.status IN ('ACTIVE','EXPIRED') AND NOT ${protectedHold}
       AND NOT EXISTS (SELECT FROM listing_appointments a WHERE a.reservation_id=h.id
         AND a.status='CONFIRMED' AND a.ends_at>clock_timestamp())`,
    [appointment.reservation_id],
  );
  if (released.rowCount)
    await db.query(
      "UPDATE listing_appointments SET status='CANCELLED' WHERE reservation_id=$1 AND status='PROPOSED'",
      [appointment.reservation_id],
    );
  return cmd.conversationId;
}

export async function disputeQueue(
  db: PoolClient,
  staff: { id: string; platform: boolean; grants: string[] },
  id?: string,
) {
  const { rows } = await db.query(
    `SELECT d.reservation_id AS id,d.version,d.status,d.reason,d.opened_at,d.resolved_at,
      l.title,c.name AS community,h.amount,t.community_id,
      EXISTS(SELECT FROM listing_handover_confirmations WHERE reservation_id=h.id AND user_id=t.buyer_id) AS buyer_confirmed,
      EXISTS(SELECT FROM listing_handover_confirmations WHERE reservation_id=h.id AND user_id=t.seller_id) AS seller_confirmed,
      CASE WHEN $4::uuid IS NOT NULL THEN d.description END AS description,
      CASE WHEN $4::uuid IS NOT NULL THEN d.resolution END AS resolution,
      CASE WHEN $4::uuid IS NOT NULL THEN d.escalation_reason END AS escalation_reason,
      CASE WHEN $4::uuid IS NOT NULL THEN (
        SELECT json_agg(e ORDER BY e.id) FROM (
          SELECT m.id,m.body,m.created_at,CASE WHEN m.sender_id=t.buyer_id THEN 'Buyer' ELSE 'Seller' END AS author
          FROM listing_messages m WHERE m.conversation_id=t.id AND m.id<=d.last_message_id ORDER BY m.id DESC LIMIT 30
        ) e
      ) END AS evidence
     FROM listing_deal_disputes d JOIN listing_reservations h ON h.id=d.reservation_id
     JOIN listing_conversations t ON t.id=h.conversation_id JOIN listings l ON l.id=h.listing_id
     JOIN communities c ON c.id=t.community_id
     WHERE ($4::uuid IS NULL OR d.reservation_id=$4)
       AND c.status='ACTIVE' AND $1 NOT IN (t.buyer_id,t.seller_id)
       AND (c.id=ANY($2::uuid[]) OR ($3 AND d.escalated_at IS NOT NULL))
     ORDER BY (d.status='RELEASED'),d.opened_at DESC LIMIT 100`,
    [staff.id, staff.grants, staff.platform, id ?? null],
  );
  return rows;
}

export async function reviewDispute(
  db: PoolClient,
  staff: { id: string; platform: boolean; grants: string[] },
  cmd: {
    id: string;
    communityId: string;
    version: number;
    decision: "ESCALATE" | "RELEASE";
    reason: string;
  },
) {
  const {
    rows: [deal],
  } = await db.query(
    `SELECT h.conversation_id,t.buyer_id,t.seller_id,d.escalated_at
     FROM listing_reservations h JOIN listing_conversations t ON t.id=h.conversation_id
     JOIN listings l ON l.id=h.listing_id JOIN listing_deal_disputes d ON d.reservation_id=h.id
     WHERE h.id=$1 AND t.community_id=$2 FOR UPDATE OF l`,
    [cmd.id, cmd.communityId],
  );
  const communityAdmin = staff.grants.includes(cmd.communityId);
  if (
    !deal ||
    [deal.buyer_id, deal.seller_id].includes(staff.id) ||
    (!communityAdmin && (!staff.platform || !deal.escalated_at))
  )
    throw new ForbiddenException();
  const update =
    cmd.decision === "ESCALATE"
      ? await db.query(
          `UPDATE listing_deal_disputes SET status='ESCALATED',version=version+1,
       escalated_at=clock_timestamp(),escalated_by=$3,escalation_reason=$4
       WHERE reservation_id=$1 AND version=$2 AND status='OPEN' AND $5`,
          [cmd.id, cmd.version, staff.id, cmd.reason, communityAdmin],
        )
      : await db.query(
          `UPDATE listing_deal_disputes d SET status='RELEASED',version=version+1,
       resolved_at=clock_timestamp(),resolved_by=$3,resolution=$4
       FROM listing_reservations h WHERE d.reservation_id=$1 AND h.id=d.reservation_id
         AND d.version=$2 AND h.status='ACTIVE'
         AND ((d.status='OPEN' AND $5) OR (d.status='ESCALATED' AND $6))`,
          [
            cmd.id,
            cmd.version,
            staff.id,
            cmd.reason,
            communityAdmin,
            staff.platform,
          ],
        );
  if (!update.rowCount)
    throw new ConflictException(
      "This case has changed or is assigned to a different administrator.",
    );
  if (cmd.decision === "RELEASE") {
    await db.query(
      "UPDATE listing_reservations SET status='CANCELLED' WHERE id=$1",
      [cmd.id],
    );
    await db.query(
      `WITH cancelled AS (
         UPDATE listing_appointments SET status='CANCELLED'
         WHERE conversation_id=$1 AND kind='PICKUP' AND status IN ('PROPOSED','CONFIRMED')
           AND starts_at>clock_timestamp() RETURNING id
       )
       UPDATE listing_appointment_changes SET status='CANCELLED'
       WHERE status='PENDING' AND appointment_id IN (SELECT id FROM cancelled)`,
      [deal.conversation_id],
    );
  }
  await db.query(
    `INSERT INTO notification_events(community_id,user_id,kind,target)
     SELECT $1,unnest($2::uuid[]),'reservations',$3`,
    [cmd.communityId, [deal.buyer_id, deal.seller_id], deal.conversation_id],
  );
  return cmd.id;
}
