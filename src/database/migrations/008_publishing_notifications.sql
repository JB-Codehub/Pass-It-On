ALTER TABLE announcements
 ADD COLUMN starts_at timestamptz NOT NULL DEFAULT now(),
 ADD COLUMN pinned boolean NOT NULL DEFAULT false,
 ADD COLUMN notify boolean NOT NULL DEFAULT false,
 ADD COLUMN status text NOT NULL DEFAULT 'PUBLISHED' CHECK(status IN ('DRAFT','PUBLISHED','ARCHIVED')),
 ADD COLUMN version integer NOT NULL DEFAULT 1;

UPDATE announcements SET starts_at=created_at;
ALTER TABLE community_providers ADD COLUMN contact text;

CREATE TABLE notification_preferences (
 user_id uuid PRIMARY KEY REFERENCES users,
 announcements boolean NOT NULL DEFAULT true,
 chat boolean NOT NULL DEFAULT true,
 appointments boolean NOT NULL DEFAULT true,
 reservations boolean NOT NULL DEFAULT true
);
CREATE TABLE notification_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL REFERENCES communities,
 user_id uuid NOT NULL REFERENCES users,
 kind text NOT NULL CHECK(kind IN ('chat','appointments','reservations')),
 target uuid NOT NULL REFERENCES listing_conversations,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notification_events_inbox ON notification_events(user_id,community_id,created_at DESC);
CREATE TABLE notification_reads (
 user_id uuid NOT NULL REFERENCES users,
 event_id uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('announcement','chat','appointments','reservations')),
 read_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,event_id,kind)
);
