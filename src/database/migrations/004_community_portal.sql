ALTER TABLE users ADD COLUMN avatar bytea, ADD COLUMN avatar_version integer NOT NULL DEFAULT 1;
CREATE TABLE community_providers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL REFERENCES communities,
 name text NOT NULL,clearance_note text NOT NULL,valid_until date NOT NULL,approved_by uuid NOT NULL REFERENCES users,
 UNIQUE(community_id,id), UNIQUE(community_id,name)
);
ALTER TABLE services ADD COLUMN provider_id uuid;
ALTER TABLE services ADD FOREIGN KEY(community_id,provider_id) REFERENCES community_providers(community_id,id);
CREATE TABLE announcements(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL REFERENCES communities,
 title text NOT NULL,body text NOT NULL,author_id uuid NOT NULL REFERENCES users,created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz);
CREATE INDEX announcement_feed ON announcements(community_id,created_at DESC);
