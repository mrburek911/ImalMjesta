-- =====================================================================
-- ImalMjesta Final - database schema (PostgreSQL 13 or newer)
--
-- How to run it:  npm run db:reset   (or: psql -d imalmjesta_final -f db/schema.sql)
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
--  * 2.9: no table changes. "Delete my account" deletes the row in users;
--    ON DELETE CASCADE then removes its logins and reports (usersController.js).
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
    id             SERIAL PRIMARY KEY, -- SERIAL = the database counts 1, 2, 3 ... by itself; PRIMARY KEY = this number identifies the row and is never used twice
    name           VARCHAR(80)  NOT NULL CHECK (char_length(btrim(name)) >= 2), -- text of at most 80 characters; NOT NULL = must be filled in; btrim cuts spaces at the ends, so "   " is not a name
    email          VARCHAR(254) NOT NULL UNIQUE CHECK (email = lower(email)), -- UNIQUE = two accounts cannot have the same e-mail (error 23505 in authController.js); lower() = only small letters, so Ana@x.ba and ana@x.ba cannot both exist
    password_hash  TEXT         NOT NULL, -- TEXT = any length; here stands the bcrypt hash, never the password itself
    role           VARCHAR(20)  NOT NULL DEFAULT 'driver' -- DEFAULT = used when nothing is given: every new account is a normal driver
                   CHECK (role IN ('driver', 'admin')), -- CHECK = a rule the database itself enforces, even if a program has a mistake
    trust_points   INTEGER      NOT NULL DEFAULT 0 CHECK (trust_points >= 0), -- grows with correct reports (server/utils/trust.js); never below 0
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now() -- TIMESTAMPTZ = a moment with time zone; now() = the moment of saving
); -- end of users

-- ---------------------------------------------------------------------
-- 2.6 sessions: one row per open login (one per browser). The login cookie
-- only works while its row exists, so logging out really ends it.
-- ---------------------------------------------------------------------
CREATE TABLE sessions ( -- one row per login
    id          UUID        PRIMARY KEY, -- UUID = a long random name such as 3f2a...; it cannot be guessed. The same id is inside the signed cookie (server/middleware/auth.js)
    user_id     INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE, -- REFERENCES = the number has to exist in the table users; ON DELETE CASCADE = if the user is deleted, the logins disappear as well
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(), -- filled in by itself when somebody logs in
    expires_at  TIMESTAMPTZ NOT NULL, -- after this moment the login no longer counts (the same time as in the cookie)
    CONSTRAINT sessions_expiry_after_creation CHECK (expires_at > created_at) -- CONSTRAINT gives the rule a name, so an error message says which rule was broken
); -- end of sessions

CREATE INDEX idx_sessions_user ON sessions (user_id); -- an index is like the index of a book: the database finds the rows of a user without reading the whole table

-- ---------------------------------------------------------------------
-- zones: one parking area (a lot or a group of spots)
-- ---------------------------------------------------------------------
CREATE TABLE zones ( -- one row per parking zone
    id                  SERIAL PRIMARY KEY, -- 1, 2, 3 ... given by the database; it stands in the address /zones/5
    name                VARCHAR(120)  NOT NULL CHECK (char_length(btrim(name)) >= 2), -- the name on the map; the same check as for user names
    lat                 NUMERIC(9,6)  NOT NULL CHECK (lat BETWEEN -90 AND 90), -- NUMERIC(9,6) = 9 digits, 6 of them after the point: about 10 cm exact. BETWEEN = the two limits are allowed too
    lng                 NUMERIC(9,6)  NOT NULL CHECK (lng BETWEEN -180 AND 180), -- east/west; the same form
    type                VARCHAR(10)   NOT NULL CHECK (type IN ('free', 'paid', 'private', 'unknown')), -- one of four words; the same list stands in zonesController.js (2.5: 'unknown' = nobody told us yet if it is free or paid)
    area                VARCHAR(80)   CHECK (area IS NULL OR char_length(btrim(area)) >= 2), -- 2.4: a part of Ilidža such as 'Pejton'. No NOT NULL here, so it may stay empty; if it is filled in, it needs 2 real characters
    access              VARCHAR(10)   NOT NULL DEFAULT 'public' CHECK (access IN ('public', 'customers', 'residents')), -- 2.5: everybody, only customers, or only residents; without information it is 'public'
    price_per_hour      NUMERIC(6,2)  CHECK (price_per_hour >= 0), -- NUMERIC(6,2) = up to 9999.99 KM. 2.4: empty (NULL) means "price not known", which is not the same as 0
    time_limit_minutes  INTEGER       CHECK (time_limit_minutes IS NULL OR time_limit_minutes > 0), -- the longest stay in minutes; empty = no limit was entered
    payment_methods     TEXT[]        NOT NULL DEFAULT '{}' -- TEXT[] = a list of texts; '{}' = the empty list
                        CHECK (payment_methods <@ ARRAY['cash', 'card', 'sms', 'ticket_machine', 'mobile_app']::TEXT[]), -- <@ means "is contained in": every method in the list has to be one of these five
    payment_note        VARCHAR(300), -- 2.2: the admin explains in one sentence how to pay; may stay empty
    is_accessible       BOOLEAN       NOT NULL DEFAULT FALSE, -- BOOLEAN = only TRUE or FALSE; without information FALSE
    accessible_spots    INTEGER, -- 2.1: how many; the rule further down belongs to it. Empty = not entered yet
    has_ramp            BOOLEAN       NOT NULL DEFAULT FALSE, -- TRUE if a ramp can close the parking; only then may drivers report 'closed'
    CONSTRAINT zones_free_has_no_price CHECK (type <> 'free' OR (price_per_hour IS NOT NULL AND price_per_hour = 0)), -- "A OR B" is how a database says "if not A, then B": either the zone is not free, or its price is exactly 0
    CONSTRAINT zones_unknown_has_no_price CHECK (type <> 'unknown' OR price_per_hour IS NULL), -- 2.5: either the type is known, or there is no price
    CONSTRAINT zones_accessible_spots_valid CHECK ( -- 2.1: the rule for the number of accessible spots
        accessible_spots IS NULL -- first possibility: no number was entered
        OR (is_accessible AND accessible_spots BETWEEN 1 AND 500) -- second possibility: the zone has such spots and the number lies between 1 and 500
    ) -- end of the accessible_spots rule
); -- end of zones

CREATE INDEX idx_zones_type       ON zones (type); -- for the filter "zone type" on the map
CREATE INDEX idx_zones_area       ON zones (area); -- 2.4: for the filter "area" on the map
CREATE INDEX idx_zones_accessible ON zones (is_accessible) WHERE is_accessible; -- WHERE = only the accessible zones are in this index, so it stays small

-- ---------------------------------------------------------------------
-- status_reports: "free / crowded / full / closed", valid 30 minutes
-- ('closed' = ramp down; the API only accepts it for zones with has_ramp)
-- ---------------------------------------------------------------------
CREATE TABLE status_reports ( -- one row per report from a driver
    id          SERIAL PRIMARY KEY, -- 1, 2, 3 ... given by the database
    zone_id     INTEGER     NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- which zone; if the zone is deleted, its reports disappear too
    user_id     INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE, -- who reported; if the account is deleted, the reports disappear too
    status      VARCHAR(10) NOT NULL CHECK (status IN ('free', 'crowded', 'full', 'closed')), -- the same four words as in statusReportsController.js
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(), -- the moment of the report; statistics use it
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '30 minutes'), -- 30 minutes later the report no longer counts, but it stays in the table for the statistics
    CONSTRAINT status_reports_expiry_after_creation CHECK (expires_at > created_at) -- a report that ends before it begins would be nonsense
); -- end of status_reports

CREATE INDEX idx_status_reports_zone_expires ON status_reports (zone_id, expires_at); -- index over two columns: for the most frequent question "which reports of zone X still count?"
CREATE INDEX idx_status_reports_expires      ON status_reports (expires_at); -- for "all reports that still count", needed for the whole map
CREATE INDEX idx_status_reports_user         ON status_reports (user_id); -- for "my reports" on the profile page, and the 5-minute rule
CREATE INDEX idx_status_reports_created      ON status_reports (created_at); -- for statistics such as "the last 30 days"
CREATE INDEX idx_status_reports_zone_created ON status_reports (zone_id, created_at); -- 2.1: for "what is zone X usually like?"

-- ---------------------------------------------------------------------
-- problem_reports: problems with the place itself (blocked accessible
-- spots, broken ticket machines, missing signs, unclear prices)
-- ---------------------------------------------------------------------
CREATE TABLE problem_reports ( -- one row per problem report
    id           SERIAL PRIMARY KEY, -- 1, 2, 3 ... given by the database
    zone_id      INTEGER      NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- the place of the problem
    user_id      INTEGER      NOT NULL REFERENCES users (id) ON DELETE CASCADE, -- who reported it; only the admin sees the name
    category     VARCHAR(30)  NOT NULL CHECK (category IN ( -- the kind of problem; the same five words as in problemReportsController.js
                     'accessible_blocked',  -- bins, snow or building works on a spot for people with a disability (a place, never a person)
                     'broken_meter',        -- the ticket machine or meter does not work
                     'missing_sign',        -- a sign is missing or cannot be understood
                     'unclear_pricing',     -- it is not clear how much it costs
                     'other')),             -- everything else; the two closing brackets end the list and the CHECK
    description  VARCHAR(1000) NOT NULL CHECK (char_length(btrim(description)) >= 5), -- between 5 and 1000 characters, spaces at the ends do not count
    status       VARCHAR(12)  NOT NULL DEFAULT 'open' -- every new report starts as 'open'
                 CHECK (status IN ('open', 'in_progress', 'resolved')), -- new, being handled, finished; the admin changes it
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now() -- when it was reported
); -- end of problem_reports

CREATE INDEX idx_problem_reports_zone    ON problem_reports (zone_id); -- for "problems of zone X"
CREATE INDEX idx_problem_reports_status  ON problem_reports (status); -- for the filter by status on the admin page
CREATE INDEX idx_problem_reports_created ON problem_reports (created_at); -- for the monthly CSV file and the problem map
CREATE INDEX idx_problem_reports_user    ON problem_reports (user_id); -- for "my problem reports" on the profile page

-- ---------------------------------------------------------------------
-- leaving_notices: "I'm leaving now" - short-lived (5 minutes) hints
-- ---------------------------------------------------------------------
CREATE TABLE leaving_notices ( -- one row per notice
    id          SERIAL PRIMARY KEY, -- 1, 2, 3 ... given by the database
    zone_id     INTEGER     NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- where a spot gets free
    user_id     INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE, -- who is leaving; the name is never shown to others
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(), -- when it was sent
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '5 minutes'), -- 5 minutes later it disappears from the map
    CONSTRAINT leaving_notices_expiry_after_creation CHECK (expires_at > created_at) -- the end has to be later than the beginning
); -- end of leaving_notices

CREATE INDEX idx_leaving_notices_zone_expires ON leaving_notices (zone_id, expires_at); -- for "how many are leaving zone X now?"
CREATE INDEX idx_leaving_notices_expires      ON leaving_notices (expires_at); -- for "all notices that still count"

-- ---------------------------------------------------------------------
-- 2.1 ramp_schedules: weekly times when a ramp is planned to be down.
-- While an entry applies, the zone is shown as 'closed' automatically.
-- Weekday uses ISO numbers: 1 = Monday ... 7 = Sunday (Sarajevo time).
-- A closure over midnight is entered as two rows (e.g. 22:00-24:00 and 00:00-06:00).
-- ---------------------------------------------------------------------
CREATE TABLE ramp_schedules ( -- one row per weekly closure period
    id          SERIAL PRIMARY KEY, -- 1, 2, 3 ... given by the database
    zone_id     INTEGER      NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- the zone with the ramp; deleted together with the zone
    weekday     SMALLINT     NOT NULL CHECK (weekday BETWEEN 1 AND 7), -- SMALLINT = a small whole number: 1 = Monday ... 7 = Sunday
    starts_at   TIME         NOT NULL, -- TIME = only a time of day, without a date, in the local time of Sarajevo
    ends_at     TIME         NOT NULL, -- when it opens again; '24:00' = the end of the day
    note        VARCHAR(120), -- for example "Football match"; may stay empty
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(), -- when the admin added it
    CONSTRAINT ramp_schedules_end_after_start CHECK (ends_at > starts_at) -- the end has to be later than the start; a closure over midnight needs two rows
); -- end of ramp_schedules

CREATE INDEX idx_ramp_schedules_zone_day ON ramp_schedules (zone_id, weekday); -- for "is there a closure of zone X on day Y?"

-- ---------------------------------------------------------------------
-- 2.1 alerts: announcements from the municipality/admin, e.g.
-- "Match on Saturday - stadium parking closed". Shown on every page from
-- 7 days before they start until they end. zone_id is optional.
-- ---------------------------------------------------------------------
CREATE TABLE alerts ( -- one row per announcement
    id          SERIAL PRIMARY KEY, -- 1, 2, 3 ... given by the database
    message     VARCHAR(300) NOT NULL CHECK (char_length(btrim(message)) >= 3), -- at least 3 real characters, at most 300, so it fits into the banner
    zone_id     INTEGER      REFERENCES zones (id) ON DELETE CASCADE, -- no NOT NULL: an announcement can be about the whole town
    starts_at   TIMESTAMPTZ  NOT NULL, -- the beginning
    ends_at     TIMESTAMPTZ  NOT NULL, -- the end; after it the banner disappears
    created_by  INTEGER      REFERENCES users (id) ON DELETE SET NULL, -- ON DELETE SET NULL: if the admin's account is deleted, the announcement stays and only the author becomes empty
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(), -- when it was written
    CONSTRAINT alerts_end_after_start CHECK (ends_at > starts_at) -- the end has to be later than the start
); -- end of alerts

CREATE INDEX idx_alerts_ends ON alerts (ends_at); -- for "which announcements have not ended?"

-- ---------------------------------------------------------------------
-- 2.2 pay_points: where to pay for a zone (ticket machines, kiosks...).
-- Entered by the admin by clicking the map. Shown on the map and in the
-- zone details. The API only accepts points within 2 km of their zone.
-- ---------------------------------------------------------------------
CREATE TABLE pay_points ( -- one row per place to pay
    id          SERIAL PRIMARY KEY, -- 1, 2, 3 ... given by the database
    zone_id     INTEGER      NOT NULL REFERENCES zones (id) ON DELETE CASCADE, -- the zone where this machine is used; deleted together with the zone
    lat         NUMERIC(9,6) NOT NULL CHECK (lat BETWEEN -90 AND 90), -- north/south, about 10 cm exact
    lng         NUMERIC(9,6) NOT NULL CHECK (lng BETWEEN -180 AND 180), -- east/west, about 10 cm exact
    note        VARCHAR(120), -- for example "Next to the main entrance"; may stay empty
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now() -- when the admin added it
); -- end of pay_points

CREATE INDEX idx_pay_points_zone ON pay_points (zone_id); -- for "where can I pay for zone X?"
