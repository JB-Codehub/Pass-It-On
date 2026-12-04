ALTER TABLE sessions ADD COLUMN community_id uuid REFERENCES communities;
UPDATE sessions s SET community_id=i.community_id FROM invitation_redemptions r JOIN invitations i ON i.id=r.invitation_id WHERE s.id=r.session_id;
ALTER TABLE community_memberships ADD COLUMN version integer NOT NULL DEFAULT 1;
CREATE TABLE command_receipts (
 actor_id uuid NOT NULL REFERENCES users, scope text NOT NULL, operation text NOT NULL, request_key uuid NOT NULL,
 request_hash text NOT NULL, result jsonb NOT NULL, PRIMARY KEY(actor_id,scope,operation,request_key)
);
CREATE TABLE login_attempts (bucket text PRIMARY KEY, started timestamptz NOT NULL, attempts integer NOT NULL);
