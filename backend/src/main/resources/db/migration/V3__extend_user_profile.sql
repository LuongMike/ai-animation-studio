-- Slice 1A UI: extended registration profile fields.
ALTER TABLE users ADD COLUMN phone VARCHAR(30);
ALTER TABLE users ADD COLUMN job_title VARCHAR(100);
ALTER TABLE users ADD COLUMN organization VARCHAR(100);
ALTER TABLE users ADD COLUMN bio VARCHAR(300);
