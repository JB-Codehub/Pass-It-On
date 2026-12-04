ALTER TABLE communities
 ADD COLUMN address text,
 ADD COLUMN location text,
 ADD COLUMN rules text,
 ADD COLUMN cover_photo bytea,
 ADD COLUMN member_approval text NOT NULL DEFAULT 'MANUAL' CHECK (member_approval IN ('MANUAL','AUTO','HYBRID')),
 ADD COLUMN post_approval text NOT NULL DEFAULT 'MANUAL' CHECK (post_approval IN ('MANUAL','AUTO','HYBRID')),
 ADD COLUMN auto_category_id uuid,
 ADD COLUMN auto_price_limit numeric(12,2) CHECK (auto_price_limit >= 0),
 ADD FOREIGN KEY (id,auto_category_id) REFERENCES categories(community_id,id),
 ADD CHECK (post_approval <> 'HYBRID' OR (auto_category_id IS NOT NULL AND auto_price_limit IS NOT NULL));
