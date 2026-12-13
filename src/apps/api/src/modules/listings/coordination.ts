import { ConflictException, ForbiddenException } from "@nestjs/common";
import type { PoolClient } from "pg";
import { confirmHandover, hasDispute, protectedHold } from "./handover";
import { openDispute, reportMissedPickup } from "./deal-exceptions";
import type { Coordination } from "./coordination.schema";
import { activeSeller } from "./seller-access";

const unavailable = () =>
  new ConflictException(
    "This action is unavailable for the current listing, time or request.",
  );

export async function coordinate(
  db: PoolClient,
  user: string,
  cmd: Coordination,
  sellerOnly = false,
): Promise<string> {
  if (cmd.operation === "start-chat") {
    const result = await db.query(
      `INSERT INTO listing_conversations(community_id,listing_id,buyer_id,seller_id)
   SELECT l.community_id,l.id,$3,l.seller_id FROM listings l JOIN categories c ON c.id=l.category_id
   WHERE l.id=$1 AND l.community_id=$2 AND l.status='PUBLISHED' AND c.status='ACTIVE' AND l.seller_id<>$3 AND ${activeSeller}
   ON CONFLICT (listing_id,buyer_id) DO UPDATE SET buyer_id=excluded.buyer_id RETURNING id`,
      [cmd.listingId, cmd.communityId, user],
    );
    if (!result.rowCount) throw unavailable();
    return result.rows[0].id;
  }
  const {
    rows: [thread],
  } = await db.query(
    `SELECT t.*,l.version,l.status,l.price_amount,l.price_type,l.collect_by,l.available_from,l.available_until
  FROM listing_conversations t JOIN listings l ON l.id=t.listing_id
  WHERE t.id=$1 AND t.community_id=$2 AND $3 IN (t.buyer_id,t.seller_id)
   AND (NOT $4::boolean OR (t.seller_id=$3 AND l.staff_sale)) AND ${activeSeller}
   AND EXISTS(SELECT FROM community_memberships m JOIN users u ON u.id=m.user_id
     WHERE m.community_id=t.community_id AND m.user_id=t.buyer_id
       AND m.status='APPROVED' AND u.status='ACTIVE')
  FOR UPDATE OF l`,
    [cmd.conversationId, cmd.communityId, user, sellerOnly],
  );
  if (!thread) throw new ForbiddenException();
  const conversation = cmd.conversationId;
  if (cmd.operation === "confirm-handover")
    return confirmHandover(db, user, thread, cmd);
  if (cmd.operation === "open-handover-dispute")
    return openDispute(db, user, thread.version, cmd);
  if (cmd.operation === "report-missed-appointment")
    return reportMissedPickup(db, user, cmd);
  if (cmd.operation === "send-message") {
    await db.query(
      "INSERT INTO listing_messages(conversation_id,sender_id,body) VALUES($1,$2,$3)",
      [conversation, user, cmd.body],
    );
    return conversation;
  }
  if (cmd.operation === "request-appointment-change") {
    const {
      rows: [appointment],
    } = await db.query(
      `SELECT id,kind FROM listing_appointments WHERE id=$1 AND conversation_id=$2
      AND status='CONFIRMED' AND starts_at>clock_timestamp() AND
      (starts_at<>$3::timestamptz OR ends_at<>$4::timestamptz)`,
      [cmd.appointmentId, conversation, cmd.startsAt, cmd.endsAt],
    );
    if (!appointment) throw unavailable();
    await lockParticipants(db, thread);
    await assertSlot(
      db,
      thread,
      appointment.id,
      { startsAt: cmd.startsAt, endsAt: cmd.endsAt, kind: appointment.kind },
      appointment.id,
    );
    await db.query(
      "UPDATE listing_appointment_changes SET status='CANCELLED' WHERE appointment_id=$1 AND status='PENDING' AND starts_at<=clock_timestamp()",
      [appointment.id],
    );
    const pending = await db.query(
      "INSERT INTO listing_appointment_changes(appointment_id,requested_by,starts_at,ends_at,reason) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
      [appointment.id, user, cmd.startsAt, cmd.endsAt, cmd.reason || null],
    );
    if (!pending.rowCount)
      throw new ConflictException(
        "There is already a proposed change for this appointment.",
      );
    return conversation;
  }
  if (cmd.operation === "respond-appointment-change") {
    const {
      rows: [change],
    } = await db.query(
      `SELECT r.appointment_id,r.requested_by,r.starts_at,r.ends_at,a.kind
      FROM listing_appointment_changes r JOIN listing_appointments a ON a.id=r.appointment_id
      WHERE r.id=$1 AND a.conversation_id=$2 AND a.status='CONFIRMED' AND a.starts_at>clock_timestamp()
      AND r.status='PENDING' AND r.starts_at>clock_timestamp()`,
      [cmd.id, conversation],
    );
    if (!change) throw unavailable();
    if ((cmd.decision === "CANCEL") !== (change.requested_by === user))
      throw new ForbiddenException();
    if (cmd.decision === "ACCEPT") {
      await lockParticipants(db, thread);
      await assertSlot(
        db,
        thread,
        change.appointment_id,
        {
          startsAt: change.starts_at,
          endsAt: change.ends_at,
          kind: change.kind,
        },
        change.appointment_id,
      );
      const updated = await db.query(
        "UPDATE listing_appointments SET starts_at=$2,ends_at=$3 WHERE id=$1 AND starts_at>clock_timestamp()",
        [change.appointment_id, change.starts_at, change.ends_at],
      );
      if (!updated.rowCount) throw unavailable();
    }
    const outcome = {
      ACCEPT: "ACCEPTED",
      DECLINE: "DECLINED",
      CANCEL: "CANCELLED",
    }[cmd.decision];
    await db.query(
      "UPDATE listing_appointment_changes SET status=$2 WHERE id=$1",
      [cmd.id, outcome],
    );
    return conversation;
  }
  if (cmd.operation === "respond-appointment") {
    if (cmd.decision === "ACCEPT") {
      await lockParticipants(db, thread);
      await assertSlot(db, thread, cmd.id);
    }
    const next = {
      ACCEPT: "CONFIRMED",
      DECLINE: "DECLINED",
      CANCEL: "CANCELLED",
    }[cmd.decision];
    const r = await db.query(
      `UPDATE listing_appointments SET status=$4
   WHERE id=$1 AND conversation_id=$2 AND
    (($4='CANCELLED' AND status IN ('PROPOSED','CONFIRMED')) OR
    ($4 IN ('CONFIRMED','DECLINED') AND status='PROPOSED' AND proposed_by<>$3))
   AND starts_at>clock_timestamp() RETURNING id`,
      [cmd.id, conversation, user, next],
    );
    if (!r.rowCount) throw unavailable();
    if (cmd.decision === "CANCEL")
      await db.query(
        "UPDATE listing_appointment_changes SET status='CANCELLED' WHERE appointment_id=$1 AND status='PENDING'",
        [cmd.id],
      );
    return conversation;
  }
  if (cmd.operation === "respond-reservation") {
    if (cmd.decision !== "CANCEL" && thread.seller_id !== user)
      throw new ForbiddenException();
    if (cmd.decision === "ACCEPT" && thread.status !== "PUBLISHED")
      throw unavailable();
    await db.query(
      `UPDATE listing_reservations h SET status='EXPIRED' WHERE listing_id=$1 AND status IN ('REQUESTED','ACTIVE') AND expires_at<=clock_timestamp() AND NOT ${protectedHold}`,
      [thread.listing_id],
    );
    const next = { ACCEPT: "ACTIVE", DECLINE: "DECLINED", CANCEL: "CANCELLED" }[
      cmd.decision
    ];
    const r = await db.query(
      `UPDATE listing_reservations h SET status=$4,
     expires_at=CASE WHEN $4='ACTIVE' THEN LEAST(clock_timestamp()+interval '24 hours',$5::timestamptz) ELSE h.expires_at END
   WHERE h.id=$1 AND h.conversation_id=$2 AND (h.status='REQUESTED' OR ($4='CANCELLED' AND h.status='ACTIVE'
     AND NOT ${protectedHold}))
   AND ($4<>'ACTIVE' OR (h.listing_version=$3 AND ($5::timestamptz IS NULL OR $5>clock_timestamp())
    AND NOT EXISTS(SELECT FROM listing_reservations other WHERE other.listing_id=h.listing_id AND other.status='ACTIVE'))) RETURNING id`,
      [cmd.id, conversation, thread.version, next, thread.collect_by],
    );
    if (!r.rowCount) throw unavailable();
    if (cmd.decision === "CANCEL")
      await db.query(
        "UPDATE listing_appointments SET status='CANCELLED' WHERE conversation_id=$1 AND kind='PICKUP' AND status IN ('PROPOSED','CONFIRMED') AND starts_at>now()",
        [conversation],
      );
    return conversation;
  }
  if (thread.status !== "PUBLISHED") throw unavailable();
  if (cmd.operation === "propose-appointment") {
    await lockParticipants(db, thread);
    await assertSlot(db, thread, null, cmd);
    await db.query(
      `INSERT INTO listing_appointments(conversation_id,proposed_by,kind,starts_at,ends_at,reservation_id)
       VALUES($1,$2,$3,$4,$5,
         (SELECT id FROM listing_reservations WHERE conversation_id=$1 AND status='ACTIVE' AND $3='PICKUP'))`,
      [conversation, user, cmd.kind, cmd.startsAt, cmd.endsAt],
    );
    return conversation;
  }
  if (thread.buyer_id !== user) throw new ForbiddenException();
  const proposed = Math.round(Number(cmd.amount) * 100),
    asked = Math.round(Number(thread.price_amount) * 100);
  const [min, max] =
    thread.price_type === "NEGOTIABLE"
      ? [Math.ceil((asked * 9) / 10), Math.floor((asked * 11) / 10)]
      : [asked, asked];
  if (proposed < min || proposed > max) throw unavailable();
  await db.query(
    `UPDATE listing_reservations h SET status='EXPIRED' WHERE listing_id=$1 AND status IN ('REQUESTED','ACTIVE') AND expires_at<=clock_timestamp() AND NOT ${protectedHold}`,
    [thread.listing_id],
  );
  const r = await db.query(
    `INSERT INTO listing_reservations(conversation_id,listing_id,listing_version,amount,expires_at)
  SELECT $1,$2,$3,$4,LEAST(clock_timestamp()+interval '24 hours',$5::timestamptz)
  WHERE ($5::timestamptz IS NULL OR $5>clock_timestamp()) AND NOT EXISTS(SELECT FROM listing_reservations h WHERE h.listing_id=$2 AND h.status='ACTIVE')
  ON CONFLICT DO NOTHING RETURNING id`,
    [
      conversation,
      thread.listing_id,
      thread.version,
      cmd.amount,
      thread.collect_by,
    ],
  );
  if (!r.rowCount) throw unavailable();
  return conversation;
}
type Participants = {
  id: string;
  buyer_id: string;
  seller_id: string;
  listing_id: string;
  available_from: Date | null;
  available_until: Date | null;
  collect_by: Date | null;
  status: string;
};
async function lockParticipants(db: PoolClient, thread: Participants) {
  for (const participant of [thread.buyer_id, thread.seller_id].sort()) {
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,41))", [
      participant,
    ]);
  }
}
async function assertSlot(
  db: PoolClient,
  thread: Participants,
  id: string | null,
  proposal?: { startsAt: string | Date; endsAt: string | Date; kind: string },
  ignoredAppointment: string | null = null,
) {
  const slot =
    proposal ??
    (
      await db.query(
        'SELECT starts_at AS "startsAt",ends_at AS "endsAt",kind FROM listing_appointments WHERE id=$1 AND conversation_id=$2',
        [id, thread.id],
      )
    ).rows[0];
  if (!slot || thread.status !== "PUBLISHED") throw unavailable();
  const result = await db.query(
    `SELECT 1 WHERE $1::timestamptz>clock_timestamp() AND $2::timestamptz>$1
  AND ($3::timestamptz IS NULL OR $1 >= $3) AND ($4::timestamptz IS NULL OR $2 <= $4)
  AND ($5::timestamptz IS NULL OR $2 <= $5)
  AND ($6='INSPECTION' OR EXISTS(SELECT FROM listing_reservations h WHERE h.conversation_id=$7 AND h.status='ACTIVE' AND h.expires_at >= $2
    AND NOT ${hasDispute} AND NOT EXISTS (
      SELECT FROM listing_appointments a WHERE (a.id=$9 OR a.id=$10) AND a.reservation_id IS NOT NULL AND a.reservation_id<>h.id
    )))
  AND NOT EXISTS (SELECT FROM listing_appointments a JOIN listing_conversations t ON t.id=a.conversation_id
   WHERE a.status='CONFIRMED' AND ($9::uuid IS NULL OR a.id<>$9) AND a.starts_at<$2 AND a.ends_at>$1 AND (t.buyer_id=ANY($8::uuid[]) OR t.seller_id=ANY($8::uuid[])))`,
    [
      slot.startsAt,
      slot.endsAt,
      thread.available_from,
      thread.available_until,
      thread.collect_by,
      slot.kind,
      thread.id,
      [thread.buyer_id, thread.seller_id],
      ignoredAppointment,
      id,
    ],
  );
  if (!result.rowCount) throw unavailable();
}
export async function inbox(
  db: PoolClient,
  community: string,
  user: string,
  sellerOnly = false,
) {
  const threads = (
    await db.query(
      `SELECT t.id,t.listing_id,l.title,l.status,l.price_type,l.price_amount,
  l.available_from,l.available_until,l.collect_by,t.buyer_id=$2 AS buyer,
  u.name AS contact,t.created_at
 FROM listing_conversations t JOIN listings l ON l.id=t.listing_id
 JOIN users u ON u.id=CASE WHEN t.buyer_id=$2 THEN t.seller_id ELSE t.buyer_id END
 WHERE t.community_id=$1 AND $2 IN(t.buyer_id,t.seller_id)
 AND (NOT $3::boolean OR (t.seller_id=$2 AND l.staff_sale)) AND (NOT l.staff_sale OR ${activeSeller})
 ORDER BY t.created_at DESC LIMIT 100`,
      [community, user, sellerOnly],
    )
  ).rows;
  const ids = threads.map((t) => t.id);
  const messages = (
    await db.query(
      `SELECT t.id AS conversation_id,m.id,m.created_at,m.body,m.sender_id=$2 AS mine
 FROM listing_conversations t CROSS JOIN LATERAL
 (SELECT * FROM listing_messages WHERE conversation_id=t.id ORDER BY id DESC LIMIT 100) m
 WHERE t.id=ANY($1::uuid[]) ORDER BY m.id`,
      [ids, user],
    )
  ).rows;
  const appointments = (
    await db.query(
      `SELECT a.id,a.conversation_id,a.kind,a.starts_at,a.ends_at,a.status,a.proposed_by=$2 AS mine,a.starts_at>now() AS upcoming,
     (a.kind='PICKUP' AND a.status='CONFIRMED' AND a.ends_at<=now()
       AND NOT EXISTS (SELECT FROM listing_reservations h WHERE h.conversation_id=a.conversation_id
         AND (h.id=a.reservation_id OR a.reservation_id IS NULL)
         AND (h.status='COMPLETED' OR (h.status='ACTIVE' AND ${protectedHold})))) AS can_report_missed
 FROM listing_appointments a WHERE a.conversation_id=ANY($1::uuid[]) ORDER BY a.starts_at`,
      [ids, user],
    )
  ).rows;
  const reservations = (
    await db.query(
      `SELECT h.id,h.conversation_id,h.amount,h.expires_at,t.completed_at,d.status AS dispute_status,
 d.resolved_at,
 mine.confirmed_at AS confirmed_by_me,peer.confirmed_at AS confirmed_by_peer,
 CASE WHEN d.status IN ('OPEN','ESCALATED') THEN 'DISPUTED'
      WHEN h.status IN ('ACTIVE','REQUESTED') AND h.expires_at<=clock_timestamp() AND mine.confirmed_at IS NULL AND peer.confirmed_at IS NULL
      THEN 'EXPIRED' ELSE h.status END AS status
 FROM listing_reservations h LEFT JOIN listing_transactions t ON t.reservation_id=h.id
 LEFT JOIN listing_deal_disputes d ON d.reservation_id=h.id
 LEFT JOIN listing_handover_confirmations mine ON mine.reservation_id=h.id AND mine.user_id=$2
 LEFT JOIN listing_handover_confirmations peer ON peer.reservation_id=h.id AND peer.user_id<>$2
 WHERE h.conversation_id=ANY($1::uuid[]) ORDER BY COALESCE(t.completed_at,h.expires_at) DESC`,
      [ids, user],
    )
  ).rows;
  const appointmentChanges = (
    await db.query(
      `SELECT r.id,r.appointment_id,a.conversation_id,r.starts_at,r.ends_at,
    r.reason,r.status,r.requested_by=$2 AS mine
    FROM listing_appointment_changes r JOIN listing_appointments a ON a.id=r.appointment_id
    WHERE a.conversation_id=ANY($1::uuid[]) AND a.status='CONFIRMED' AND a.starts_at>now() AND r.status='PENDING' AND r.starts_at>now()
    ORDER BY r.created_at DESC`,
      [ids, user],
    )
  ).rows;
  return { threads, messages, appointments, reservations, appointmentChanges };
}
