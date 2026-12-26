-- =====================================================================
-- ImalMjesta 2.7 - database schema (PostgreSQL 13 or newer)
--
-- How to run it:  npm run db:reset   (or: psql -d imalmjesta_27 -f db/schema.sql)
-- WARNING: this file deletes and recreates all tables (for development).
--
-- Design notes:
--  * Status reports and "leaving now" notices are never deleted by a timer.
--    Every query filters on expires_at > now(), so old rows simply stop
--    counting but stay available for statistics and "typical occupancy".
--  * All timestamps are TIMESTAMPTZ (stored in UTC). Queries convert them to
--    the 'Europe/Sarajevo' time zone when they need local hours or weekdays.
--  * New in 2.1: zones.accessible_spots, the ramp_schedules table and the
--    alerts table.
--  * New in 2.2: zones.payment_note and the pay_points table (ticket machines).
--  * 2.3: no photos and no reports about other people. problem_reports has
--    no photo columns any more, and the categories 'accessible_misuse' and
--    'overcharging' were removed: reports are about places, not people.
--  * New in 2.5: zone type 'unknown' (free or paid not known) and zones.access
--    (who may park: everybody, customers only, residents only).
--  * New in 2.6: the sessions table (open logins), so logging out works on the server.
--  * New in 2.4: zones.area (part of Ilidža), and zones.price_per_hour may be
--    NULL = "price not known". A wrong price is worse than no price.
-- =====================================================================

-- Delete the old tables first (CASCADE also removes indexes and foreign keys).
DROP TABLE IF EXISTS pay_points       CASCADE; -- 2.2: ticket machines / places to pay
DROP TABLE IF EXISTS alerts           CASCADE; -- 2.1: announcements shown on every page
DROP TABLE IF EXISTS ramp_schedules   CASCADE; -- 2.1: planned ramp closures
DROP TABLE IF EXISTS leaving_notices  CASCADE; -- "I'm leaving now" notices
DROP TABLE IF EXISTS problem_reports  CASCADE; -- problem reports (broken machines, signs, prices...)
DROP TABLE IF EXISTS status_reports   CASCADE; -- free / crowded / full / closed reports
DROP TABLE IF EXISTS zones            CASCADE; -- parking zones
DROP TABLE IF EXISTS sessions         CASCADE; -- 2.6: open logins
DROP TABLE IF EXISTS users            CASCADE; -- user accounts

-- ---------------------------------------------------------------------
-- users: drivers and municipality/admin accounts
-- ---------------------------------------------------------------------
CREATE TABLE users ( -- one row per account
    id             SERIAL PRIMARY KEY, -- automatic number that identifies the user
    name           VARCHAR(80)  NOT NULL CHECK (char_length(btrim(name)) >= 2), -- display name, at least 2 real characters
    email          VARCHAR(254) NOT NULL UNIQUE CHECK (email = lower(email)), -- login e-mail, always stored in lower case, unique
    password_hash  TEXT         NOT NULL, -- bcrypt hash of the password (never the password itself)
    role           VARCHAR(20)  NOT NULL DEFAULT 'driver' -- what the user may do
                   CHECK (role IN ('driver', 'admin')), -- only these two roles exist
    trust_points   INTEGER      NOT NULL DEFAULT 0 CHECK (trust_points >= 0), -- reliability score, never negative
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now() -- when the account was created
); -- end of users

-- ---------------------------------------------------------------------
-- 2.6 sessions: one row per open login (one per browser). The login cookie
-- only works while its row exists, so logging out really ends it.
-- ---------------------------------------------------------------------
CREATE TABLE sessions ( -- one row per login
    id          UUID        PRIMARY KEY, -- random id, also stored inside the signed login cookie
    user_id     INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE, -- who is logged in; deleted together with the user
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(), -- when they logged in
    expires_at  TIMESTAMPTZ NOT NULL, -- when the login ends by itself (the same time as in the cookie)
    CONSTRAINT sessions_expiry_after_creation CHECK (expires_at > created_at) -- expiry must be after creation
); -- end of sessions

CREATE INDEX idx_sessions_user ON sessions (user_id); -- all logins of one user

-- ---------------------------------------------------------------------
-- zones: one parking area (a lot or a group of spots)
-- ---------------------------------------------------------------------
CREATE TABLE zones ( -- one row per parking zone
    id                  SERIAL PRIMARY KEY, -- automatic zone number
    name                VARCHAR(120)  NOT NULL CHECK (char_length(btrim(name)) >= 2), -- zone name shown to users
    lat                 NUMERIC(9,6)  NOT NULL CHECK (lat BETWEEN -90 AND 90), -- latitude, 6 decimals (about 10 cm)
    lng                 NUMERIC(9,6)  NOT NULL CHECK (lng BETWEEN -180 AND 180), -- longitude, 6 decimals
    type                VARCHAR(10)   NOT NULL CHECK (type IN ('free', 'paid', 'private', 'unknown')), -- kind of parking (2.5: 'unknown' = nobody told us yet if it is free or paid)
    area                VARCHAR(80)   CHECK (area IS NULL OR char_length(btrim(area)) >= 2), -- 2.4: part of Ilidža, e.g. 'Pejton' (NULL = not entered)
    access              VARCHAR(10)   NOT NULL DEFAULT 'public' CHECK (access IN ('public', 'customers', 'residents')), -- 2.5: who may park here
    price_per_hour      NUMERIC(6,2)  CHECK (price_per_hour >= 0), -- price in KM per hour (2.4: NULL = price not known)
    time_limit_minutes  INTEGER       CHECK (time_limit_minutes IS NULL OR time_limit_minutes > 0), -- maximum stay; NULL = no limit entered
    payment_methods     TEXT[]        NOT NULL DEFAULT '{}' -- list of accepted payment methods
                        CHECK (payment_methods <@ ARRAY['cash', 'card', 'sms', 'ticket_machine', 'mobile_app']::TEXT[]), -- only known methods
    payment_note        VARCHAR(300), -- 2.2: how to pay, in the admin's words (NULL = not entered)
    is_accessible       BOOLEAN       NOT NULL DEFAULT FALSE, -- TRUE if the zone has spots for people with disabilities
    accessible_spots    INTEGER, -- 2.1: how many accessible spots (NULL = not entered yet)
    has_ramp            BOOLEAN       NOT NULL DEFAULT FALSE, -- TRUE if a ramp can close the lot (status 'closed' allowed)
    CONSTRAINT zones_free_has_no_price CHECK (type <> 'free' OR (price_per_hour IS NOT NULL AND price_per_hour = 0)), -- a free zone must cost 0 (2.4: and may not be "not known")
    CONSTRAINT zones_unknown_has_no_price CHECK (type <> 'unknown' OR price_per_hour IS NULL), -- 2.5: free or paid not known, so no price either
    CONSTRAINT zones_accessible_spots_valid CHECK ( -- 2.1: rule for accessible_spots
        accessible_spots IS NULL -- either the number is not known
        OR (is_accessible AND accessible_spots BETWEEN 1 AND 500) -- or the zone is accessible and the number is sensible
    ) -- end of the accessible_spots rule
); -- end of zones

CREATE INDEX idx_zones_type       ON zones (type); -- speeds up the "zone type" filter
CREATE INDEX idx_zones_area       ON zones (area); -- 2.4: speeds up the "area" filter
CREATE INDEX idx_zones_accessible ON zones (is_accessible) WHERE is_accessible; -- speeds up "accessible only"

-- ---------------------------------------------------------------------
-- status_reports: "free / crowded / full / closed", valid 30 minutes
-- ('closed' = ramp down; the API only accepts it for zones with has_ramp)
-- ---------------------------------------------------------------------
CREATE TABLE status_reports ( -- one row per report from a driver
    id          SERIAL PRIMARY KEY, -- automatic report number
    zone_id     INTEGER     NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- which zone; deleted together with the zone
    user_id     INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE, -- who reported; deleted together with the user
    status      VARCHAR(10) NOT NULL CHECK (status IN ('free', 'crowded', 'full', 'closed')), -- what the driver saw
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(), -- when it was reported
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '30 minutes'), -- when it stops counting
    CONSTRAINT status_reports_expiry_after_creation CHECK (expires_at > created_at) -- expiry must be after creation
); -- end of status_reports

CREATE INDEX idx_status_reports_zone_expires ON status_reports (zone_id, expires_at); -- "active reports for zone X" (the main query)
CREATE INDEX idx_status_reports_expires      ON status_reports (expires_at); -- "all active reports"
CREATE INDEX idx_status_reports_user         ON status_reports (user_id); -- "my reports" on the profile page
CREATE INDEX idx_status_reports_created      ON status_reports (created_at); -- statistics by date
CREATE INDEX idx_status_reports_zone_created ON status_reports (zone_id, created_at); -- 2.1: typical occupancy per zone

-- ---------------------------------------------------------------------
-- problem_reports: problems with the place itself (blocked accessible
-- spots, broken ticket machines, missing signs, unclear prices)
-- ---------------------------------------------------------------------
CREATE TABLE problem_reports ( -- one row per problem report
    id           SERIAL PRIMARY KEY, -- automatic number
    zone_id      INTEGER      NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- zone of the problem
    user_id      INTEGER      NOT NULL REFERENCES users (id) ON DELETE CASCADE, -- who reported it
    category     VARCHAR(30)  NOT NULL CHECK (category IN ( -- kind of problem, one of:
                     'accessible_blocked',  -- accessible spot blocked (bins, snow, works...)
                     'broken_meter',        -- ticket machine or meter not working
                     'missing_sign',        -- sign missing or unclear
                     'unclear_pricing',     -- price not clear
                     'other')),             -- anything else
    description  VARCHAR(1000) NOT NULL CHECK (char_length(btrim(description)) >= 5), -- what happened, 5-1000 characters
    status       VARCHAR(12)  NOT NULL DEFAULT 'open' -- handling status
                 CHECK (status IN ('open', 'in_progress', 'resolved')), -- only these three
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now() -- when it was reported
); -- end of problem_reports

CREATE INDEX idx_problem_reports_zone    ON problem_reports (zone_id); -- problems per zone
CREATE INDEX idx_problem_reports_status  ON problem_reports (status); -- admin filter by status
CREATE INDEX idx_problem_reports_created ON problem_reports (created_at); -- monthly export
CREATE INDEX idx_problem_reports_user    ON problem_reports (user_id); -- "my problem reports"

-- ---------------------------------------------------------------------
-- leaving_notices: "I'm leaving now" - short-lived (5 minutes) hints
-- ---------------------------------------------------------------------
CREATE TABLE leaving_notices ( -- one row per notice
    id          SERIAL PRIMARY KEY, -- automatic number
    zone_id     INTEGER     NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- zone being left
    user_id     INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE, -- driver who is leaving
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(), -- when the notice was sent
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '5 minutes'), -- when it disappears
    CONSTRAINT leaving_notices_expiry_after_creation CHECK (expires_at > created_at) -- expiry after creation
); -- end of leaving_notices

CREATE INDEX idx_leaving_notices_zone_expires ON leaving_notices (zone_id, expires_at); -- active notices per zone
CREATE INDEX idx_leaving_notices_expires      ON leaving_notices (expires_at); -- all active notices

-- ---------------------------------------------------------------------
-- 2.1 ramp_schedules: weekly times when a ramp is planned to be down.
-- While an entry applies, the zone is shown as 'closed' automatically.
-- Weekday uses ISO numbers: 1 = Monday ... 7 = Sunday (Sarajevo time).
-- A closure over midnight is entered as two rows (e.g. 22:00-24:00 and 00:00-06:00).
-- ---------------------------------------------------------------------
CREATE TABLE ramp_schedules ( -- one row per weekly closure period
    id          SERIAL PRIMARY KEY, -- automatic number
    zone_id     INTEGER      NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- zone with the ramp
    weekday     SMALLINT     NOT NULL CHECK (weekday BETWEEN 1 AND 7), -- day of the week (1 = Monday)
    starts_at   TIME         NOT NULL, -- local time the ramp goes down
    ends_at     TIME         NOT NULL, -- local time the ramp goes up ('24:00' = midnight)
    note        VARCHAR(120), -- optional reason, e.g. "Football match"
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(), -- when the entry was added
    CONSTRAINT ramp_schedules_end_after_start CHECK (ends_at > starts_at) -- the period must not be empty or reversed
); -- end of ramp_schedules

CREATE INDEX idx_ramp_schedules_zone_day ON ramp_schedules (zone_id, weekday); -- "entries for zone X on day Y"

-- ---------------------------------------------------------------------
-- 2.1 alerts: announcements from the municipality/admin, e.g.
-- "Match on Saturday - stadium parking closed". Shown on every page from
-- 7 days before they start until they end. zone_id is optional.
-- ---------------------------------------------------------------------
CREATE TABLE alerts ( -- one row per announcement
    id          SERIAL PRIMARY KEY, -- automatic number
    message     VARCHAR(300) NOT NULL CHECK (char_length(btrim(message)) >= 3), -- the text shown to everyone
    zone_id     INTEGER      REFERENCES zones (id) ON DELETE CASCADE, -- optional zone it is about
    starts_at   TIMESTAMPTZ  NOT NULL, -- when the event starts
    ends_at     TIMESTAMPTZ  NOT NULL, -- when the event ends (the alert disappears)
    created_by  INTEGER      REFERENCES users (id) ON DELETE SET NULL, -- admin who wrote it (kept if the account is deleted)
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(), -- when the alert was written
    CONSTRAINT alerts_end_after_start CHECK (ends_at > starts_at) -- the end must be after the start
); -- end of alerts

CREATE INDEX idx_alerts_ends ON alerts (ends_at); -- "alerts that have not ended yet"

-- ---------------------------------------------------------------------
-- 2.2 pay_points: where to pay for a zone (ticket machines, kiosks...).
-- Entered by the admin by clicking the map. Shown on the map and in the
-- zone details. The API only accepts points within 2 km of their zone.
-- ---------------------------------------------------------------------
CREATE TABLE pay_points ( -- one row per place to pay
    id          SERIAL PRIMARY KEY, -- automatic number
    zone_id     INTEGER      NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- the zone it belongs to; deleted with the zone
    lat         NUMERIC(9,6) NOT NULL CHECK (lat BETWEEN -90 AND 90), -- latitude, 6 decimals
    lng         NUMERIC(9,6) NOT NULL CHECK (lng BETWEEN -180 AND 180), -- longitude, 6 decimals
    note        VARCHAR(120), -- optional description, e.g. "Next to the main entrance"
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now() -- when it was added
); -- end of pay_points

CREATE INDEX idx_pay_points_zone ON pay_points (zone_id); -- "places to pay for zone X"
