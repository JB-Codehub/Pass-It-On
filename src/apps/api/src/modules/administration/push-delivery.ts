import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import {
  notificationEligible,
  notificationPreference,
  notifyAnnouncement,
} from "./notifications";

export function trustedPushEndpoint(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.hash &&
      ([
        "fcm.googleapis.com",
        "updates.push.services.mozilla.com",
        "web.push.apple.com",
      ].includes(url.hostname) ||
        url.hostname.endsWith(".notify.windows.com"))
    );
  } catch {
    return false;
  }
}
const endpoint = z.string().max(2048).refine(trustedPushEndpoint);
const key = (bytes: number) =>
  z
    .string()
    .max(120)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .refine((value) => Buffer.from(value, "base64url").length === bytes);
export const deviceAction = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("enable"),
    endpoint,
    keys: z.strictObject({ p256dh: key(65), auth: key(16) }),
  }),
  z.strictObject({ action: z.literal("disable"), id: z.uuid() }),
  z.strictObject({ action: z.literal("presence"), visible: z.boolean() }),
]);
export function vapid() {
  const {
    VAPID_PUBLIC_KEY: publicKey,
    VAPID_PRIVATE_KEY: privateKey,
    VAPID_SUBJECT: subject,
  } = process.env;
  return publicKey && privateKey && subject
    ? { publicKey, privateKey, subject }
    : null;
}

export async function reminders(db: Pool) {
  await db.query(
    `INSERT INTO notification_events (community_id,user_id,kind,target,reminder_for,event_key)
      SELECT t.community_id,recipient.id,'appointments',t.id,a.starts_at,'appointment-reminder:'||a.id||':'||extract(epoch FROM a.starts_at)
      FROM listing_appointments a JOIN listing_conversations t ON t.id=a.conversation_id
      CROSS JOIN LATERAL (VALUES(t.buyer_id),(t.seller_id)) recipient(id)
      WHERE a.status='CONFIRMED' AND a.starts_at BETWEEN clock_timestamp()+interval '5 minutes' AND clock_timestamp()+interval '1 hour'
        AND EXISTS(SELECT FROM communities c WHERE c.id=t.community_id AND c.status='ACTIVE')
      ON CONFLICT DO NOTHING`,
  );
  await db.query(
    `INSERT INTO notification_events (community_id,user_id,kind,target,event_key)
      SELECT t.community_id,recipient.id,'reservations',t.id,'reservation-expired:'||h.id||':'||extract(epoch FROM h.expires_at)
      FROM listing_reservations h JOIN listing_conversations t ON t.id=h.conversation_id
      CROSS JOIN LATERAL (VALUES(t.buyer_id),(t.seller_id)) recipient(id)
      WHERE h.status IN ('REQUESTED','ACTIVE','EXPIRED') AND h.expires_at BETWEEN clock_timestamp()-interval '1 day' AND clock_timestamp()
        AND NOT EXISTS(SELECT FROM listing_handover_confirmations f WHERE f.reservation_id=h.id)
        AND NOT EXISTS(SELECT FROM listing_deal_disputes d WHERE d.reservation_id=h.id AND d.status IN ('OPEN','ESCALATED'))
      ON CONFLICT DO NOTHING`,
  );
}
export function planRetry(
  attempts: number,
  status?: number,
  retryAfter?: string,
  now = Date.now(),
) {
  if (status === 404 || status === 410) return "expired";
  if (
    attempts >= 6 ||
    (status && status < 500 && status !== 429 && status !== 408)
  )
    return "failed";
  const hint =
    retryAfter &&
    (/^\d+$/.test(retryAfter)
      ? now + Number(retryAfter) * 1000
      : Date.parse(retryAfter));
  return new Date(
    Math.max(
      now + Math.min(3600000, 30000 * 2 ** (attempts - 1)),
      Number(hint) || 0,
    ),
  );
}

export async function drainPush(
  db: Pool,
  scheduled = false,
  provider?: typeof import("web-push").sendNotification,
) {
  if (scheduled) {
    await notifyAnnouncement(db);
    await reminders(db);
  }
  const keys = vapid();
  if (!keys) return 0;
  const lease = randomUUID();
  const { rows } = await db.query(
    `WITH jobs AS (
       SELECT event_id,subscription_id FROM push_delivery WHERE finished_at IS NULL AND available_at<=now()
       ORDER BY available_at,event_id LIMIT 16 FOR UPDATE SKIP LOCKED
     ) UPDATE push_delivery d SET available_at=now()+interval '2 minutes',lease_id=$1,attempts=d.attempts+1
       FROM jobs j WHERE (d.event_id,d.subscription_id)=(j.event_id,j.subscription_id)
       RETURNING d.event_id,d.subscription_id,d.attempts`,
    [lease],
  );
  if (!rows.length) return 0;
  const send = provider ?? (await import("web-push")).sendNotification;
  async function deliver(job: {
    event_id: string;
    subscription_id: string;
    attempts: number;
  }) {
    const ids = [job.event_id, job.subscription_id, lease];
    const {
      rows: [target],
    } = await db.query(
      `SELECT p.endpoint,p.p256dh,p.auth,e.id FROM notification_events e JOIN push_subscriptions p ON p.id=$2 AND e.user_id=p.user_id
       JOIN sessions s ON s.id=p.session_id AND s.user_id=p.user_id AND s.revoked_at IS NULL AND s.expires_at>now()
       WHERE e.id=$1 AND e.created_at>now()-interval '1 day' AND e.deleted_at IS NULL AND e.read_at IS NULL
       AND p.disabled_at IS NULL AND (p.foreground_until IS NULL OR p.foreground_until<=now())
       AND ${notificationEligible} AND ${notificationPreference}
       AND (e.reminder_for IS NULL OR (e.reminder_for>now() AND EXISTS(
         SELECT FROM listing_appointments a WHERE a.conversation_id=e.target AND a.status='CONFIRMED' AND a.starts_at=e.reminder_for
         AND e.event_key='appointment-reminder:'||a.id||':'||extract(epoch FROM a.starts_at)
       )))
       AND (e.kind<>'announcement' OR EXISTS(SELECT FROM announcements a WHERE a.id=e.target AND a.status='PUBLISHED'
         AND (a.expires_at IS NULL OR a.expires_at>now())))
       AND (e.event_key IS NULL OR e.event_key NOT LIKE 'reservation-expired:%' OR EXISTS(
         SELECT FROM listing_reservations h WHERE h.conversation_id=e.target
         AND h.status IN ('REQUESTED','ACTIVE','EXPIRED') AND h.expires_at<=now()
         AND e.event_key='reservation-expired:'||h.id||':'||extract(epoch FROM h.expires_at)
         AND NOT EXISTS(SELECT FROM listing_handover_confirmations f WHERE f.reservation_id=h.id)
         AND NOT EXISTS(SELECT FROM listing_deal_disputes d WHERE d.reservation_id=h.id AND d.status IN ('OPEN','ESCALATED'))
       ))`,
      ids.slice(0, 2),
    );
    let outcome: string | Date =
      target && trustedPushEndpoint(target.endpoint) ? "accepted" : "skipped";
    if (target && outcome === "accepted") {
      try {
        await send(
          {
            endpoint: target.endpoint,
            keys: { p256dh: target.p256dh, auth: target.auth },
          },
          JSON.stringify({ id: target.id }),
          {
            vapidDetails: keys ?? undefined,
            TTL: 3600,
            timeout: 7000,
            topic: target.id.replaceAll("-", ""),
          },
        );
      } catch (problem) {
        const failure = problem as {
          statusCode?: number;
          headers?: Record<string, string>;
        };
        outcome = planRetry(
          job.attempts,
          failure.statusCode,
          failure.headers?.["retry-after"],
        );
        if (outcome === "expired")
          await db.query(
            "UPDATE push_subscriptions SET disabled_at=now() WHERE id=$1 AND endpoint=$2 AND auth=$3",
            [job.subscription_id, target.endpoint, target.auth],
          );
        if (failure.statusCode === 401 || failure.statusCode === 403)
          console.warn("Web Push provider rejected VAPID configuration.");
      }
    }
    if (outcome instanceof Date)
      await db.query(
        "UPDATE push_delivery SET available_at=$4,lease_id=NULL WHERE event_id=$1 AND subscription_id=$2 AND lease_id=$3",
        [...ids, outcome],
      );
    else
      await db.query(
        "UPDATE push_delivery SET finished_at=now(),outcome=$4,lease_id=NULL WHERE event_id=$1 AND subscription_id=$2 AND lease_id=$3",
        [...ids, outcome],
      );
  }
  // Bound latency so a single worker execution stays inside its serverless time limit.
  for (let i = 0; i < rows.length; i += 4)
    await Promise.all(rows.slice(i, i + 4).map(deliver));
  return rows.length;
}

export async function changeDevice(
  db: PoolClient,
  user: string,
  session: string,
  raw: z.infer<typeof deviceAction>,
) {
  if (raw.action === "enable") {
    // A live endpoint is never reassigned by another account. A revoked session or a disabled device may subscribe again.
    const result = await db.query(
      `INSERT INTO push_subscriptions(user_id,session_id,endpoint,p256dh,auth) VALUES($1,$2,$3,$4,$5)
        ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,session_id=excluded.session_id,p256dh=excluded.p256dh,
           auth=excluded.auth,disabled_at=NULL,foreground_until=NULL
        WHERE push_subscriptions.user_id=$1 OR push_subscriptions.disabled_at IS NOT NULL OR NOT EXISTS(
          SELECT FROM sessions s WHERE s.id=push_subscriptions.session_id AND s.revoked_at IS NULL AND s.expires_at>now())
        RETURNING id`,
      [user, session, raw.endpoint, raw.keys.p256dh, raw.keys.auth],
    );
    return result.rows[0]?.id ?? null;
  }
  if (raw.action === "disable") {
    return (
      (
        await db.query(
          "UPDATE push_subscriptions SET disabled_at=COALESCE(disabled_at,now()) WHERE user_id=$1 AND id=$2 RETURNING id",
          [user, raw.id],
        )
      ).rows[0]?.id ?? null
    );
  }
  await db.query(
    "UPDATE push_subscriptions SET foreground_until=CASE WHEN $3 THEN now()+interval '8 seconds' ELSE NULL END WHERE user_id=$1 AND session_id=$2 AND disabled_at IS NULL",
    [user, session, raw.visible],
  );
  return session;
}
