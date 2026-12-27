-- Initial Redser account directory schema (SQLite / Cloudflare D1 compatible).
-- Store a keyed HMAC-SHA-256 of the normalized phone for exact lookup.
-- Never store or return a plaintext phone number in the public directory.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    display_name TEXT NOT NULL CHECK (length(display_name) BETWEEN 1 AND 40),
    username TEXT UNIQUE,
    avatar_url TEXT,
    phone_lookup_hash TEXT UNIQUE,
    phone_verified_at TEXT,
    searchable_by_name INTEGER NOT NULL DEFAULT 1
        CHECK (searchable_by_name IN (0, 1)),
    searchable_by_phone INTEGER NOT NULL DEFAULT 0
        CHECK (searchable_by_phone IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (searchable_by_phone = 0 OR phone_verified_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_users_display_name
    ON users(display_name COLLATE NOCASE);

CREATE INDEX IF NOT EXISTS idx_users_phone_lookup_hash
    ON users(phone_lookup_hash)
    WHERE phone_lookup_hash IS NOT NULL;

-- Authentication credentials and sessions belong in separate, hardened tables
-- in a later migration. Never use a client-supplied user ID as authentication.
