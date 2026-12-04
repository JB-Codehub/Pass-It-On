CREATE TABLE invitation_redemptions (
 invitation_id uuid NOT NULL REFERENCES invitations,
 user_id uuid NOT NULL REFERENCES users,
 request_key uuid NOT NULL,
 request_hash text NOT NULL,
 session_id uuid NOT NULL UNIQUE REFERENCES sessions,
 redeemed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (invitation_id, user_id),
 UNIQUE (invitation_id, request_key)
);
