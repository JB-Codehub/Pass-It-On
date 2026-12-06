CREATE TABLE saved_listings (
 community_id uuid NOT NULL,
 user_id uuid NOT NULL REFERENCES users,
 listing_id uuid NOT NULL,
 saved_at timestamptz NOT NULL DEFAULT now(),
 removed_at timestamptz,
 PRIMARY KEY (community_id,user_id,listing_id),
 FOREIGN KEY (community_id,listing_id) REFERENCES listings(community_id,id),
 FOREIGN KEY (community_id,user_id) REFERENCES community_memberships(community_id,user_id)
);
CREATE INDEX saved_listings_active ON saved_listings(community_id,user_id,saved_at DESC,listing_id)
 WHERE removed_at IS NULL;
