ALTER TABLE listing_reservations DROP CONSTRAINT listing_reservations_status_check;
ALTER TABLE listing_reservations ADD CONSTRAINT listing_reservations_status_check
 CHECK (status IN ('REQUESTED','ACTIVE','DECLINED','CANCELLED','EXPIRED','COMPLETED'));

CREATE TABLE listing_handover_confirmations (
 reservation_id uuid NOT NULL REFERENCES listing_reservations,
 user_id uuid NOT NULL REFERENCES users,
 amount numeric(12,2) NOT NULL CHECK(amount>=0),
 note text CHECK(length(note)<=400),
 confirmed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(reservation_id,user_id)
);

CREATE TABLE listing_transactions (
 reservation_id uuid PRIMARY KEY REFERENCES listing_reservations,
 listing_id uuid NOT NULL UNIQUE REFERENCES listings,
 listing_version integer NOT NULL,
 amount numeric(12,2) NOT NULL CHECK(amount>=0),
 completed_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(listing_id,listing_version) REFERENCES listing_revisions(listing_id,version)
);
