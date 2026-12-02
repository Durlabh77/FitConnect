-- Additive foundation only. PostGIS/btree_gist must be available on the host.
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE "Role" AS ENUM ('USER', 'OWNER', 'TRAINER', 'DIETITIAN', 'ADMIN');

CREATE TABLE users (
  id UUID PRIMARY KEY,
  normalized_email TEXT UNIQUE,
  password_hash TEXT,
  display_name TEXT NOT NULL,
  status "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  adult_attested_at TIMESTAMPTZ(3),
  email_verified_at TIMESTAMPTZ(3),
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT users_email_normalized CHECK (normalized_email IS NULL OR normalized_email = lower(trim(normalized_email))),
  CONSTRAINT users_identity_present CHECK (status = 'DELETED' OR (normalized_email IS NOT NULL AND password_hash IS NOT NULL)),
  CONSTRAINT users_display_name_nonempty CHECK (length(trim(display_name)) > 0)
);
CREATE INDEX users_status_idx ON users(status);

CREATE TABLE user_roles (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  role "Role" NOT NULL,
  granted_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role)
);

CREATE TABLE system_checks (
  id UUID PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);
