CREATE TABLE listing_appointment_changes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 appointment_id uuid NOT NULL REFERENCES listing_appointments,
 requested_by uuid NOT NULL REFERENCES users,
 starts_at timestamptz NOT NULL,
 ends_at timestamptz NOT NULL,
 reason text CHECK (length(reason)<=400),
 status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','ACCEPTED','DECLINED','CANCELLED')),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (starts_at < ends_at)
);
CREATE UNIQUE INDEX listing_appointment_one_pending_change
 ON listing_appointment_changes(appointment_id) WHERE status='PENDING';
CREATE INDEX listing_appointment_change_history
 ON listing_appointment_changes(appointment_id,created_at DESC);
