ALTER TABLE listing_reservations DROP CONSTRAINT listing_reservations_status_check;
ALTER TABLE listing_reservations ADD CONSTRAINT listing_reservations_status_check
 CHECK (status IN ('REQUESTED','ACTIVE','DECLINED','CANCELLED','EXPIRED','COMPLETED','NO_SHOW'));
ALTER TABLE listing_reservations ADD UNIQUE (conversation_id,id);

ALTER TABLE listing_appointments DROP CONSTRAINT listing_appointments_status_check;
ALTER TABLE listing_appointments
 ADD CHECK (status IN ('PROPOSED','CONFIRMED','DECLINED','CANCELLED','NO_SHOW')),
 ADD COLUMN reservation_id uuid,
 ADD COLUMN no_show_reported_by uuid REFERENCES users,
 ADD COLUMN no_show_reported_at timestamptz,
 ADD FOREIGN KEY (conversation_id,reservation_id) REFERENCES listing_reservations(conversation_id,id),
 ADD CHECK ((status='NO_SHOW') = (no_show_reported_at IS NOT NULL AND no_show_reported_by IS NOT NULL));
CREATE INDEX listing_appointments_hold ON listing_appointments(reservation_id) WHERE reservation_id IS NOT NULL;

CREATE TABLE listing_deal_disputes (
 reservation_id uuid PRIMARY KEY REFERENCES listing_reservations,
 opened_by uuid NOT NULL REFERENCES users,
 reason text NOT NULL CHECK (reason IN ('ITEM','CASH','OTHER')),
 description text NOT NULL CHECK (length(description) BETWEEN 1 AND 1000),
 last_message_id bigint,
 opened_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','ESCALATED','RELEASED')),
 version integer NOT NULL DEFAULT 1 CHECK (version>0),
 escalated_by uuid REFERENCES users,
 escalated_at timestamptz,
 escalation_reason text CHECK (length(escalation_reason) BETWEEN 1 AND 1000),
 resolved_by uuid REFERENCES users,
 resolved_at timestamptz,
 resolution text CHECK (length(resolution) BETWEEN 1 AND 1000),
 CHECK ((status='RELEASED') = (resolved_by IS NOT NULL AND resolved_at IS NOT NULL AND resolution IS NOT NULL))
);
