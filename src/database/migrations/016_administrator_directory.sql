CREATE INDEX IF NOT EXISTS sessions_user_created_at_idx
    ON sessions (user_id, created_at DESC);

ALTER TABLE user_role_assignments
    ADD COLUMN version integer NOT NULL DEFAULT 1;
