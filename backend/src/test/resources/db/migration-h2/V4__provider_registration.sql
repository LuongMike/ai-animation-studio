-- H2-compatible equivalent of db/migration/V4__provider_registration.sql.
ALTER TABLE users ADD COLUMN account_type VARCHAR(20) NOT NULL DEFAULT 'USER';
ALTER TABLE users ADD COLUMN studio_name VARCHAR(100);
ALTER TABLE users ADD COLUMN tax_code VARCHAR(30);
ALTER TABLE users ADD COLUMN website_url VARCHAR(255);
ALTER TABLE users ADD COLUMN portfolio_url VARCHAR(255);
ALTER TABLE users ADD COLUMN service_categories VARCHAR(255);
ALTER TABLE users ADD COLUMN provider_agreement BOOLEAN NOT NULL DEFAULT FALSE;
