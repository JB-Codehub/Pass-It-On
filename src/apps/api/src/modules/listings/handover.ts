import { ConflictException } from "@nestjs/common";
import type { PoolClient } from "pg";
import type { Coordination } from "./coordination.schema";

export const hasHandover =
  "EXISTS (SELECT FROM listing_handover_confirmations WHERE reservation_id=h.id)";
export const hasDispute =
  "EXISTS (SELECT FROM listing_deal_disputes WHERE reservation_id=h.id AND status IN ('OPEN','ESCALATED'))";
export const protectedHold = "(" + hasHandover + " OR " + hasDispute + ")";
export const activeHold =
  "(h.expires_at>clock_timestamp() OR " + protectedHold + ")";
export async function confirmHandover(
  db: PoolClient,
  user: string,
  thread: { id: string; listing_id: string; version: number; status: string },
  cmd: Extract<Coordination, { operation: "confirm-handover" }>,
) {
  const {
    rows: [hold],
  } = await db.query(
    `SELECT h.id,h.amount FROM listing_reservations h
   WHERE h.id=$1 AND h.conversation_id=$2 AND h.status='ACTIVE' AND h.listing_version=$3 AND ${activeHold} AND NOT ${hasDispute}`,
    [cmd.reservationId, thread.id, thread.version],
  );
  if (!hold || thread.status !== "PUBLISHED")
    throw new ConflictException(
      "This reservation is unavailable for handover.",
    );
  const paid = Number(hold.amount) > 0;
  if (
    paid
      ? cmd.cashConfirmed !== true || Number(cmd.amount) !== Number(hold.amount)
      : cmd.cashConfirmed !== undefined || cmd.amount !== undefined
  )
    throw new ConflictException(
      paid
        ? "Confirm the cash amount agreed in the reservation."
        : "Free items have no cash confirmation.",
    );
  const confirmation = await db.query(
    "INSERT INTO listing_handover_confirmations(reservation_id,user_id,amount,note) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
    [hold.id, user, hold.amount, cmd.note || null],
  );
  if (!confirmation.rowCount)
    throw new ConflictException("Your handover is already confirmed.");
  const completed = await db.query(
    `INSERT INTO listing_transactions(reservation_id,listing_id,listing_version,amount)
  SELECT h.id,h.listing_id,h.listing_version,h.amount FROM listing_reservations h JOIN listing_conversations t ON t.id=h.conversation_id
  JOIN listing_handover_confirmations b ON b.reservation_id=h.id AND b.user_id=t.buyer_id AND b.amount=h.amount
  JOIN listing_handover_confirmations s ON s.reservation_id=h.id AND s.user_id=t.seller_id AND s.amount=h.amount
  WHERE h.id=$1 ON CONFLICT DO NOTHING RETURNING reservation_id`,
    [hold.id],
  );
  if (completed.rowCount) {
    await db.query(
      "UPDATE listing_reservations SET status='COMPLETED' WHERE id=$1",
      [hold.id],
    );
    await db.query("UPDATE listings SET status='SOLD' WHERE id=$1", [
      thread.listing_id,
    ]);
    await db.query(
      "UPDATE listing_reservations SET status='CANCELLED' WHERE listing_id=$1 AND status='REQUESTED'",
      [thread.listing_id],
    );
  }
  return thread.id;
}
