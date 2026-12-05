ALTER TABLE communities DROP CONSTRAINT communities_status_check;
ALTER TABLE communities ADD CONSTRAINT communities_status_check CHECK (status IN ('DRAFT','ACTIVE','SUSPENDED','ARCHIVED'));

UPDATE categories SET status='ACTIVE',version=version+1 WHERE status='PENDING';
ALTER TABLE categories ALTER COLUMN status SET DEFAULT 'ACTIVE';
