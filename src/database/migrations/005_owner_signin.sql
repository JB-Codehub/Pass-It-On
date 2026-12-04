ALTER TABLE users ADD COLUMN login_name text UNIQUE CHECK(login_name ~ '^[a-z][a-z0-9._-]{2,49}$'),
 ADD COLUMN enrollment_key_hash text;
