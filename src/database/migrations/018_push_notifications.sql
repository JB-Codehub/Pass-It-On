ALTER TABLE notification_events DROP CONSTRAINT notification_events_target_fkey;
ALTER TABLE notification_events DROP CONSTRAINT notification_events_kind_check;
ALTER TABLE notification_events ADD CHECK (kind IN ('announcement','chat','appointments','reservations','listing','membership','transaction','escalation'));
ALTER TABLE notification_events
  ADD COLUMN read_at timestamptz,
  ADD COLUMN deleted_at timestamptz,
  ADD COLUMN event_key text,
  ADD COLUMN reminder_for timestamptz;
CREATE UNIQUE INDEX notification_events_recipient_key ON notification_events(user_id,event_key) WHERE event_key IS NOT NULL;
CREATE INDEX notification_events_visible ON notification_events(user_id,community_id,created_at DESC,id DESC) WHERE deleted_at IS NULL;

UPDATE notification_events e SET read_at=r.read_at FROM notification_reads r
 WHERE r.user_id=e.user_id AND r.event_id=e.id AND r.kind=e.kind;
INSERT INTO notification_events (community_id,user_id,kind,target,created_at,read_at,event_key)
SELECT a.community_id,m.user_id,'announcement',a.id,a.starts_at,r.read_at,'announcement:'||a.id
 FROM announcements a JOIN community_memberships m ON m.community_id=a.community_id AND m.status='APPROVED'
 LEFT JOIN notification_reads r ON r.user_id=m.user_id AND r.event_id=a.id AND r.kind='announcement'
 WHERE a.notify AND a.status='PUBLISHED' AND a.starts_at<=now() AND (a.expires_at IS NULL OR a.expires_at>now());

CREATE TABLE push_subscriptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
 session_id uuid NOT NULL REFERENCES sessions ON DELETE CASCADE,
 endpoint text NOT NULL UNIQUE,
 p256dh text NOT NULL,
 auth text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 disabled_at timestamptz,
 foreground_until timestamptz
);
CREATE INDEX push_subscriptions_user_live ON push_subscriptions(user_id) WHERE disabled_at IS NULL;

CREATE TABLE push_delivery (
 event_id uuid NOT NULL REFERENCES notification_events ON DELETE CASCADE,
 subscription_id uuid NOT NULL REFERENCES push_subscriptions ON DELETE CASCADE,
 available_at timestamptz NOT NULL DEFAULT now(),
 lease_id uuid,
 attempts integer NOT NULL DEFAULT 0,
 finished_at timestamptz,
 outcome text CHECK(outcome IN ('accepted','skipped','expired','failed')),
 PRIMARY KEY(event_id,subscription_id)
);
CREATE INDEX push_delivery_pending ON push_delivery(available_at) WHERE finished_at IS NULL;

CREATE FUNCTION enqueue_notification_delivery() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO push_delivery(event_id,subscription_id)
 SELECT NEW.id,id FROM push_subscriptions WHERE user_id=NEW.user_id AND disabled_at IS NULL;
 RETURN NEW;
END
$$;
CREATE TRIGGER notification_push_outbox AFTER INSERT ON notification_events
 FOR EACH ROW EXECUTE FUNCTION enqueue_notification_delivery();
