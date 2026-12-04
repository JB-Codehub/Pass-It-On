ALTER TABLE listings
 ADD COLUMN available_from timestamptz,
 ADD COLUMN available_until timestamptz,
 ADD CHECK ((available_from IS NULL) = (available_until IS NULL)),
 ADD CHECK (available_from IS NULL OR (available_from < available_until AND (collect_by IS NULL OR available_until <= collect_by)));

CREATE TABLE listing_conversations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL,
 listing_id uuid NOT NULL,
 buyer_id uuid NOT NULL REFERENCES users,
 seller_id uuid NOT NULL REFERENCES users,
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY (community_id,listing_id) REFERENCES listings(community_id,id),
 UNIQUE (listing_id,buyer_id),
 CHECK (buyer_id <> seller_id)
);
CREATE INDEX listing_conversations_buyer ON listing_conversations(community_id,buyer_id);
CREATE INDEX listing_conversations_seller ON listing_conversations(community_id,seller_id);

CREATE TABLE listing_messages (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 conversation_id uuid NOT NULL REFERENCES listing_conversations,
 sender_id uuid NOT NULL REFERENCES users,
 body text NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX listing_messages_thread ON listing_messages(conversation_id,id DESC);

CREATE TABLE listing_appointments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 conversation_id uuid NOT NULL REFERENCES listing_conversations,
 proposed_by uuid NOT NULL REFERENCES users,
 kind text NOT NULL CHECK (kind IN ('INSPECTION','PICKUP')),
 starts_at timestamptz NOT NULL,
 ends_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'PROPOSED' CHECK (status IN ('PROPOSED','CONFIRMED','DECLINED','CANCELLED')),
 CHECK (starts_at < ends_at)
);
CREATE INDEX listing_appointments_thread ON listing_appointments(conversation_id,starts_at);

CREATE TABLE listing_reservations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 conversation_id uuid NOT NULL REFERENCES listing_conversations,
 listing_id uuid NOT NULL REFERENCES listings,
 listing_version integer NOT NULL,
 amount numeric(12,2) NOT NULL CHECK (amount >= 0),
 status text NOT NULL DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED','ACTIVE','DECLINED','CANCELLED','EXPIRED')),
 expires_at timestamptz NOT NULL,
 FOREIGN KEY (listing_id,listing_version) REFERENCES listing_revisions(listing_id,version)
);
CREATE UNIQUE INDEX listing_reservations_one_active ON listing_reservations(listing_id) WHERE status='ACTIVE';
CREATE UNIQUE INDEX listing_reservations_one_request ON listing_reservations(conversation_id) WHERE status='REQUESTED';
