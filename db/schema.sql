-- =====================================================================
-- ImalMjesta v1.0 - database schema (PostgreSQL 13+)
--
-- Run:  psql -d imalmjesta -f db/schema.sql
-- WARNING: drops and recreates all tables (development only).
--
-- Design notes
--  * Status reports and "leaving now" notices are never deleted by a cron
--    job. Every query filters on expires_at > now(), so expired rows simply
--    stop counting but remain available for statistics.
--  * All timestamps are TIMESTAMPTZ (stored in UTC). Statistics convert to
--    the 'Europe/Sarajevo' time zone when grouping by hour.
-- =====================================================================

DROP TABLE IF EXISTS leaving_notices  CASCADE;
DROP TABLE IF EXISTS problem_reports  CASCADE;
DROP TABLE IF EXISTS status_reports   CASCADE;
DROP TABLE IF EXISTS zones            CASCADE;
DROP TABLE IF EXISTS users            CASCADE;

-- ---------------------------------------------------------------------
-- users: drivers and municipality/admin accounts
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id             SERIAL PRIMARY KEY,
    name           VARCHAR(80)  NOT NULL CHECK (char_length(btrim(name)) >= 2),
    -- The app always stores e-mails in lower case, so a plain UNIQUE is enough.
    email          VARCHAR(254) NOT NULL UNIQUE CHECK (email = lower(email)),
    password_hash  TEXT         NOT NULL,
    role           VARCHAR(20)  NOT NULL DEFAULT 'driver'
                   CHECK (role IN ('driver', 'admin')),
    -- Trust never goes negative; the app clamps at 0 (see server/utils/trust.js).
    trust_points   INTEGER      NOT NULL DEFAULT 0 CHECK (trust_points >= 0),
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- zones: a parking area (street segment, lot, group of accessible spots)
-- ---------------------------------------------------------------------
CREATE TABLE zones (
    id                  SERIAL PRIMARY KEY,
    name                VARCHAR(120)  NOT NULL CHECK (char_length(btrim(name)) >= 2),
    lat                 NUMERIC(9,6)  NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng                 NUMERIC(9,6)  NOT NULL CHECK (lng BETWEEN -180 AND 180),
    type                VARCHAR(10)   NOT NULL CHECK (type IN ('free', 'paid', 'private')),
    price_per_hour      NUMERIC(6,2)  NOT NULL DEFAULT 0 CHECK (price_per_hour >= 0),
    -- NULL means "no time limit".
    time_limit_minutes  INTEGER       CHECK (time_limit_minutes IS NULL OR time_limit_minutes > 0),
    payment_methods     TEXT[]        NOT NULL DEFAULT '{}'
                        CHECK (payment_methods <@ ARRAY['cash', 'card', 'sms', 'ticket_machine', 'mobile_app']::TEXT[]),
    is_accessible       BOOLEAN       NOT NULL DEFAULT FALSE,
    -- TRUE for lots behind a ramp/barrier: when it is down nobody can park,
    -- so drivers can report the extra status 'closed' for these zones.
    has_ramp            BOOLEAN       NOT NULL DEFAULT FALSE,
    -- A free zone must not have a price; this keeps price statistics honest.
    CONSTRAINT zones_free_has_no_price CHECK (type <> 'free' OR price_per_hour = 0)
);

CREATE INDEX idx_zones_type       ON zones (type);
CREATE INDEX idx_zones_accessible ON zones (is_accessible) WHERE is_accessible;

-- ---------------------------------------------------------------------
-- status_reports: "free / crowded / full / closed" reports, valid 30 minutes
-- ('closed' = ramp down; the API only accepts it for zones with has_ramp)
-- ---------------------------------------------------------------------
CREATE TABLE status_reports (
    id          SERIAL PRIMARY KEY,
    zone_id     INTEGER     NOT NULL REFERENCES zones (id) ON DELETE CASCADE,
    user_id     INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status      VARCHAR(10) NOT NULL CHECK (status IN ('free', 'crowded', 'full', 'closed')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '30 minutes'),
    CONSTRAINT status_reports_expiry_after_creation CHECK (expires_at > created_at)
);

-- The hot query is "active reports for zone X": zone_id + expires_at.
CREATE INDEX idx_status_reports_zone_expires ON status_reports (zone_id, expires_at);
CREATE INDEX idx_status_reports_expires      ON status_reports (expires_at);
CREATE INDEX idx_status_reports_user         ON status_reports (user_id);
CREATE INDEX idx_status_reports_created      ON status_reports (created_at);

-- ---------------------------------------------------------------------
-- problem_reports: misuse of accessible spots, pricing/sign problems
-- ---------------------------------------------------------------------
CREATE TABLE problem_reports (
    id           SERIAL PRIMARY KEY,
    zone_id      INTEGER      NOT NULL REFERENCES zones (id) ON DELETE CASCADE,
    user_id      INTEGER      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    category     VARCHAR(30)  NOT NULL CHECK (category IN (
                     'accessible_misuse',   -- car without permit on an accessible spot
                     'accessible_blocked',  -- accessible spot blocked (bins, snow, works...)
                     'broken_meter',
                     'missing_sign',
                     'overcharging',
                     'unclear_pricing',
                     'other')),
    description  VARCHAR(1000) NOT NULL CHECK (char_length(btrim(description)) >= 5),
    -- Only the relative path is stored (e.g. 'uploads/1a2b...jpg'), never the file itself.
    photo_path   TEXT,
    status       VARCHAR(12)  NOT NULL DEFAULT 'open'
                 CHECK (status IN ('open', 'in_progress', 'resolved')),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_problem_reports_zone    ON problem_reports (zone_id);
CREATE INDEX idx_problem_reports_status  ON problem_reports (status);
CREATE INDEX idx_problem_reports_created ON problem_reports (created_at);
CREATE INDEX idx_problem_reports_user    ON problem_reports (user_id);

-- ---------------------------------------------------------------------
-- leaving_notices: "I'm leaving now" - short-lived (5 minutes) hints
-- ---------------------------------------------------------------------
CREATE TABLE leaving_notices (
    id          SERIAL PRIMARY KEY,
    zone_id     INTEGER     NOT NULL REFERENCES zones (id) ON DELETE CASCADE,
    user_id     INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '5 minutes'),
    CONSTRAINT leaving_notices_expiry_after_creation CHECK (expires_at > created_at)
);

CREATE INDEX idx_leaving_notices_zone_expires ON leaving_notices (zone_id, expires_at);
CREATE INDEX idx_leaving_notices_expires      ON leaving_notices (expires_at);
