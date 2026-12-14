ALTER TABLE listings ADD COLUMN global_marketplace boolean NOT NULL DEFAULT false;

CREATE INDEX listings_global_marketplace_published
  ON listings (created_at DESC, id)
  WHERE global_marketplace AND status = 'PUBLISHED';
