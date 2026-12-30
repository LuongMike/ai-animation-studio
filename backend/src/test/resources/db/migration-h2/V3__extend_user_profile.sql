-- H2-compatible equivalent of db/migration/V3__extend_user_profile.sql.
ALTER TABLE users ADD COLUMN phone VARCHAR(30);
ALTER TABLE users ADD COLUMN job_title VARCHAR(100);
ALTER TABLE users ADD COLUMN organization VARCHAR(100);
ALTER TABLE users ADD COLUMN bio VARCHAR(300);
