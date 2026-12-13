ALTER TABLE listings ADD COLUMN staff_sale boolean NOT NULL DEFAULT false;

-- Draft scope is authorized against the current membership or staff grant by the application transaction.
ALTER TABLE listing_compose_drafts
  DROP CONSTRAINT listing_compose_drafts_community_id_owner_id_fkey,
  ADD FOREIGN KEY (community_id) REFERENCES communities(id),
  ADD FOREIGN KEY (owner_id) REFERENCES users(id);
