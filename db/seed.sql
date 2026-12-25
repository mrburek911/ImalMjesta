-- =====================================================================
-- ImalMjesta v1.0 - demo data
--
-- Run AFTER schema.sql:  psql -d imalmjesta -f db/schema.sql
--                         psql -d imalmjesta -f db/seed.sql
--
-- Area: International University of Sarajevo (IUS), Hrasnička cesta 15,
-- Ilidža. The 6 parking zones and their coordinates were provided by the
-- project team. Users and reports are demo data.
--
-- Demo accounts (passwords are bcrypt-hashed below):
--   admin@example.com  / Admin123!   (admin / municipality)
--   amra@example.com   / Demo1234!   (driver, high trust)
--   emir@example.com   / Demo1234!   (driver)
--   lejla@example.com  / Demo1234!   (driver)
--   tarik@example.com  / Demo1234!   (driver, new)
--
-- IDs are deterministic because schema.sql recreates the tables, so the
-- inserts below can refer to zone/user ids directly.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- Users (id 1 = admin, 2..5 = drivers)
-- ---------------------------------------------------------------------
INSERT INTO users (name, email, password_hash, role, trust_points) VALUES
  ('Općina Ilidža (admin)', 'admin@example.com', '$2b$12$jZguOzYsN6vELT.pXvJtQ.S6XhkLZupRODWrdJLQUFKdTYf/vjNuK', 'admin',  0),
  ('Amra Hodžić',           'amra@example.com',  '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 34),
  ('Emir Kovačević',        'emir@example.com',  '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 12),
  ('Lejla Begić',           'lejla@example.com', '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 3),
  ('Tarik Mehić',           'tarik@example.com', '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 0);

-- ---------------------------------------------------------------------
-- Zones (id 1..6)
-- ---------------------------------------------------------------------
INSERT INTO zones (name, lat, lng, type, price_per_hour, time_limit_minutes, payment_methods, is_accessible, has_ramp) VALUES
  -- 1-2: university lots. 1 KM per hour, pay cash or card at the ticket
  --      machine; both have spots for people with disabilities.
  ('IUS Parking A',                                          43.821975, 18.308192, 'paid', 1.00, NULL, ARRAY['cash','card','ticket_machine'], TRUE,  FALSE),
  ('IUS Parking B',                                          43.822848, 18.309479, 'paid', 1.00, NULL, ARRAY['cash','card','ticket_machine'], TRUE,  FALSE),
  -- 3: free public parking at the sports centre (43°49'21.8"N 18°18'40.9"E)
  ('Sportsko rekreativni centar Čarli Emir Bogunić parking', 43.822722, 18.311361, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, FALSE),
  -- 4: free, but behind a ramp: when the ramp is down nobody can park
  --    (43°49'15.6"N 18°18'23.5"E)
  ('Stadion FK Igman parking',                               43.821000, 18.306528, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, TRUE),
  -- 5-6: free public parking
  ('Močvara 1',                                              43.822827, 18.305703, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, FALSE),
  ('Močvara 2',                                              43.823528, 18.304361, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, FALSE);  -- 43°49'24.7"N 18°18'15.7"E

-- ---------------------------------------------------------------------
-- ACTIVE status reports (created in the last 30 minutes)
-- Expected derived status after seeding:
--   1 IUS A full, 2 IUS B free, 3 Čarli crowded, 4 Stadion closed,
--   5 Močvara 1 free, 6 Močvara 2 unknown
-- ---------------------------------------------------------------------
INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) VALUES
  (1, 2, 'full',    now() - INTERVAL '5 minutes',  now() + INTERVAL '25 minutes'),
  (1, 3, 'full',    now() - INTERVAL '12 minutes', now() + INTERVAL '18 minutes'),
  (1, 4, 'crowded', now() - INTERVAL '20 minutes', now() + INTERVAL '10 minutes'),
  (2, 3, 'free',    now() - INTERVAL '8 minutes',  now() + INTERVAL '22 minutes'),
  (3, 4, 'crowded', now() - INTERVAL '3 minutes',  now() + INTERVAL '27 minutes'),
  (3, 5, 'free',    now() - INTERVAL '4 minutes',  now() + INTERVAL '26 minutes'),
  (4, 2, 'closed',  now() - INTERVAL '15 minutes', now() + INTERVAL '15 minutes'),
  (5, 5, 'free',    now() - INTERVAL '25 minutes', now() + INTERVAL '5 minutes');

-- A few recently EXPIRED reports (older than 30 min): they must not count.
INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) VALUES
  (6, 3, 'full',    now() - INTERVAL '45 minutes', now() - INTERVAL '15 minutes'),
  (6, 2, 'crowded', now() - INTERVAL '2 hours',    now() - INTERVAL '90 minutes'),
  (4, 4, 'free',    now() - INTERVAL '3 hours',    now() - INTERVAL '150 minutes');

-- ---------------------------------------------------------------------
-- HISTORY: ~360 expired reports spread over the last 30 days, so the
-- statistics page has something to show. Rush hours (8-9, 12-13, 16-17)
-- are more likely to be crowded/full. The stadium (zone 4, has a ramp)
-- is often closed early in the morning and in the evening.
-- setseed() makes the data repeatable.
-- ---------------------------------------------------------------------
SELECT setseed(0.42);

INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at)
SELECT g.zone_id,
       g.user_id,
       CASE
         WHEN g.zone_id = 4 AND (g.hour < 9 OR g.hour >= 18) AND g.r2 < 0.6 THEN 'closed'
         WHEN g.hour IN (8, 9, 12, 13, 16, 17) THEN
           CASE WHEN g.r < 0.50 THEN 'full' WHEN g.r < 0.85 THEN 'crowded' ELSE 'free' END
         ELSE
           CASE WHEN g.r < 0.15 THEN 'full' WHEN g.r < 0.45 THEN 'crowded' ELSE 'free' END
       END,
       g.ts,
       g.ts + INTERVAL '30 minutes'
FROM generate_series(1, 30) AS d(day)
CROSS JOIN LATERAL (
    SELECT h.zone_id, h.user_id, h.hour, h.r, h.r2,
           ((current_date - d.day) + make_time(h.hour, h.minute, 0)) AT TIME ZONE 'Europe/Sarajevo' AS ts
    FROM (
        SELECT 1 + floor(random() * 6)::INT AS zone_id,
               2 + floor(random() * 4)::INT AS user_id,
               (ARRAY[7,8,8,8,9,9,10,11,12,12,13,14,15,15,16,16,16,17,17,18,19,20])
                   [1 + floor(random() * 22)::INT] AS hour,
               floor(random() * 60)::INT AS minute,
               random() AS r,
               random() AS r2
        -- "d.day > 0" correlates the subquery with the outer row, forcing
        -- PostgreSQL to re-run random() for every day instead of once.
        FROM generate_series(1, 12) WHERE d.day > 0
    ) h
) g;

-- ---------------------------------------------------------------------
-- Problem reports (current and previous month, for the CSV export)
-- ---------------------------------------------------------------------
INSERT INTO problem_reports (zone_id, user_id, category, description, photo_path, status, created_at) VALUES
  (1, 2, 'accessible_misuse',  'Car without a disability permit parked on the accessible spot next to the entrance.', NULL, 'open',        now() - INTERVAL '2 hours'),
  (2, 4, 'accessible_blocked', 'Snow pushed onto both accessible spots, they cannot be used.',                        NULL, 'in_progress', now() - INTERVAL '3 days'),
  (1, 3, 'broken_meter',       'Ticket machine does not accept cards, only cash works.',                              NULL, 'open',        now() - INTERVAL '1 day'),
  (2, 5, 'broken_meter',       'Ticket machine screen is black, cannot pay at all.',                                  NULL, 'resolved',    now() - INTERVAL '12 days'),
  (2, 2, 'unclear_pricing',    'No price list at the entrance of Parking B.',                                         NULL, 'open',        now() - INTERVAL '5 days'),
  (1, 3, 'overcharging',       'Machine charged 2 KM for 40 minutes although the price is 1 KM per hour.',            NULL, 'in_progress', now() - INTERVAL '9 days'),
  (4, 4, 'other',              'Ramp was down during the day although there was no match - nobody could park.',      NULL, 'open',        now() - INTERVAL '6 days'),
  (5, 2, 'missing_sign',       'No sign that says whether there is a time limit.',                                    NULL, 'resolved',    now() - INTERVAL '35 days'),
  (1, 3, 'accessible_misuse',  'Delivery van parked across the accessible spots during lunch.',                       NULL, 'resolved',    now() - INTERVAL '40 days'),
  (2, 4, 'unclear_pricing',    'Not clear whether students pay on weekends.',                                         NULL, 'open',        now() - INTERVAL '45 days');

-- ---------------------------------------------------------------------
-- One active "leaving now" notice (valid 5 minutes)
-- ---------------------------------------------------------------------
INSERT INTO leaving_notices (zone_id, user_id, created_at, expires_at) VALUES
  (1, 3, now() - INTERVAL '1 minute', now() + INTERVAL '4 minutes');

COMMIT;
