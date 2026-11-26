-- Allow passwordless accounts for Google Sign-In and track Google identity
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS google_id VARCHAR(255) UNIQUE,
    ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(30) NOT NULL DEFAULT 'LOCAL';

CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
