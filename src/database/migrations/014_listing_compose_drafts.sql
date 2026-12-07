CREATE TABLE listing_compose_drafts (
 id uuid PRIMARY KEY,
 community_id uuid NOT NULL,
 owner_id uuid NOT NULL,
 listing_id uuid,
 listing_version integer,
 fields jsonb NOT NULL,
 media jsonb NOT NULL DEFAULT '[]',
 version integer NOT NULL DEFAULT 1 CHECK(version>0),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 archived_at timestamptz,
 FOREIGN KEY (community_id,owner_id) REFERENCES community_memberships(community_id,user_id),
 FOREIGN KEY (community_id,listing_id) REFERENCES listings(community_id,id),
 CHECK ((listing_id IS NULL) = (listing_version IS NULL))
);
CREATE INDEX listing_compose_drafts_owner ON listing_compose_drafts(community_id,owner_id,updated_at DESC) WHERE archived_at IS NULL;
