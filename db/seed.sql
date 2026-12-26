-- =====================================================================
-- ImalMjesta 2.2 - demo data
--
-- Run AFTER schema.sql (npm run db:reset does both in the right order).
--
-- Area: International University of Sarajevo (IUS), Hrasnička cesta 15,
-- Ilidža. The 6 parking zones and their coordinates come from the project
-- team. Users, reports, the ramp schedule entry and the alert are demo data.
--
-- Demo accounts (passwords are stored as bcrypt hashes below):
--   admin@example.com  / Admin123!   (admin / municipality)
--   amra@example.com   / Demo1234!   (driver, high trust)
--   emir@example.com   / Demo1234!   (driver)
--   lejla@example.com  / Demo1234!   (driver)
--   tarik@example.com  / Demo1234!   (driver, new)
--
-- IDs are predictable because schema.sql recreates the tables, so the
-- inserts below can refer to zone and user ids directly.
-- =====================================================================

BEGIN; -- everything below succeeds together or not at all

-- ---------------------------------------------------------------------
-- Users (id 1 = admin, 2..5 = drivers)
-- ---------------------------------------------------------------------
INSERT INTO users (name, email, password_hash, role, trust_points) VALUES -- add the 5 demo accounts
  ('Općina Ilidža (admin)', 'admin@example.com', '$2b$12$jZguOzYsN6vELT.pXvJtQ.S6XhkLZupRODWrdJLQUFKdTYf/vjNuK', 'admin',  0), -- id 1: admin, password Admin123!
  ('Amra Hodžić',           'amra@example.com',  '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 34), -- id 2: high trust, password Demo1234!
  ('Emir Kovačević',        'emir@example.com',  '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 12), -- id 3: reliable
  ('Lejla Begić',           'lejla@example.com', '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 3), -- id 4: new
  ('Tarik Mehić',           'tarik@example.com', '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 0); -- id 5: brand new

-- ---------------------------------------------------------------------
-- Zones (id 1..6). Time limits and accessible spot counts are left empty
-- (NULL): the admin fills in the real values on the admin page.
-- ---------------------------------------------------------------------
INSERT INTO zones (name, lat, lng, type, price_per_hour, time_limit_minutes, payment_methods, is_accessible, accessible_spots, has_ramp, payment_note) VALUES -- add the 6 zones (2.2: + payment_note)
  ('IUS Parking A',                                          43.821975, 18.308192, 'paid', 1.00, NULL, ARRAY['cash','card','ticket_machine'], TRUE,  NULL, FALSE, '1 KM za 1 sat, gotovinom ili karticom na automatu. / 1 KM for 1 hour, cash or card at the ticket machine.'), -- id 1: university lot, 1 KM/h, accessible spots (2.2: payment note from the project team)
  ('IUS Parking B',                                          43.822848, 18.309479, 'paid', 1.00, NULL, ARRAY['cash','card','ticket_machine'], TRUE,  NULL, FALSE, '1 KM za 1 sat, gotovinom ili karticom na automatu. / 1 KM for 1 hour, cash or card at the ticket machine.'), -- id 2: university lot, same rules as A (2.2: payment note from the project team)
  ('Sportsko rekreativni centar Čarli Emir Bogunić parking', 43.822722, 18.311361, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, NULL, FALSE, NULL), -- id 3: free public parking at the sports centre
  ('Stadion FK Igman parking',                               43.821000, 18.306528, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, NULL, TRUE, NULL), -- id 4: free, behind a ramp
  ('Močvara 1',                                              43.822827, 18.305703, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, NULL, FALSE, NULL), -- id 5: free public parking
  ('Močvara 2',                                              43.823528, 18.304361, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, NULL, FALSE, NULL); -- id 6: free public parking

-- ---------------------------------------------------------------------
-- ACTIVE status reports (created in the last 30 minutes).
-- Expected status right after seeding (unless the demo ramp schedule
-- below applies at that moment):
--   1 IUS A full, 2 IUS B free, 3 Čarli crowded, 4 Stadion closed,
--   5 Močvara 1 free, 6 Močvara 2 unknown
-- ---------------------------------------------------------------------
INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) VALUES -- add the active reports
  (1, 2, 'full',    now() - INTERVAL '5 minutes',  now() + INTERVAL '25 minutes'), -- Amra: IUS A full
  (1, 3, 'full',    now() - INTERVAL '12 minutes', now() + INTERVAL '18 minutes'), -- Emir: IUS A full
  (1, 4, 'crowded', now() - INTERVAL '20 minutes', now() + INTERVAL '10 minutes'), -- Lejla: IUS A crowded (outweighed)
  (2, 3, 'free',    now() - INTERVAL '8 minutes',  now() + INTERVAL '22 minutes'), -- Emir: IUS B free
  (3, 4, 'crowded', now() - INTERVAL '3 minutes',  now() + INTERVAL '27 minutes'), -- Lejla: Čarli crowded
  (3, 5, 'free',    now() - INTERVAL '4 minutes',  now() + INTERVAL '26 minutes'), -- Tarik: Čarli free (lower weight)
  (4, 2, 'closed',  now() - INTERVAL '15 minutes', now() + INTERVAL '15 minutes'), -- Amra: stadium ramp down
  (5, 5, 'free',    now() - INTERVAL '25 minutes', now() + INTERVAL '5 minutes'); -- Tarik: Močvara 1 free

-- A few recently EXPIRED reports (older than 30 min): they must not count.
INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) VALUES -- add expired reports
  (6, 3, 'full',    now() - INTERVAL '45 minutes', now() - INTERVAL '15 minutes'), -- expired 15 minutes ago
  (6, 2, 'crowded', now() - INTERVAL '2 hours',    now() - INTERVAL '90 minutes'), -- expired 90 minutes ago
  (4, 4, 'free',    now() - INTERVAL '3 hours',    now() - INTERVAL '150 minutes'); -- expired 150 minutes ago

-- ---------------------------------------------------------------------
-- HISTORY: about 1680 expired reports over the last 56 days (8 weeks), so
-- statistics and "typical occupancy" have data. On weekdays the rush
-- hours (8-9, 12-13, 16-17) are often crowded or full; weekends are
-- calmer. The stadium (zone 4) is often closed early and late.
-- setseed() makes the random numbers the same on every reset.
-- ---------------------------------------------------------------------
SELECT setseed(0.42); -- fixed starting point for random()

INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) -- add generated history rows
SELECT g.zone_id, -- random zone 1..6
       g.user_id, -- random driver 2..5
       CASE -- choose the status from the hour, weekday and random numbers
         WHEN g.zone_id = 4 AND (g.hour < 9 OR g.hour >= 18) AND g.r2 < 0.6 THEN 'closed' -- stadium: ramp often down early/late
         WHEN g.weekend THEN -- Saturday and Sunday: calmer
           CASE WHEN g.r < 0.08 THEN 'full' WHEN g.r < 0.30 THEN 'crowded' ELSE 'free' END -- mostly free
         WHEN g.hour IN (8, 9, 12, 13, 16, 17) THEN -- weekday rush hours
           CASE WHEN g.r < 0.55 THEN 'full' WHEN g.r < 0.88 THEN 'crowded' ELSE 'free' END -- mostly full or crowded
         ELSE -- other weekday hours
           CASE WHEN g.r < 0.15 THEN 'full' WHEN g.r < 0.45 THEN 'crowded' ELSE 'free' END -- mixed
       END, -- end of the status choice
       g.ts, -- created_at: the generated moment
       g.ts + INTERVAL '30 minutes' -- expires_at: 30 minutes later (already in the past)
FROM generate_series(1, 56) AS d(day) -- one row per day: 1 = yesterday ... 56 = eight weeks ago
CROSS JOIN LATERAL ( -- for each day, build 30 reports
    SELECT h.zone_id, h.user_id, h.hour, h.r, h.r2, -- pass the random values through
           EXTRACT(ISODOW FROM current_date - d.day) IN (6, 7) AS weekend, -- TRUE on Saturday (6) and Sunday (7)
           ((current_date - d.day) + make_time(h.hour, h.minute, 0)) AT TIME ZONE 'Europe/Sarajevo' AS ts -- local date + time as a real timestamp
    FROM ( -- the random part
        SELECT 1 + floor(random() * 6)::INT AS zone_id, -- zone 1..6
               2 + floor(random() * 4)::INT AS user_id, -- user 2..5
               (ARRAY[7,8,8,8,9,9,10,11,12,12,13,14,15,15,16,16,16,17,17,18,19,20]) -- hours, rush hours appear more often
                   [1 + floor(random() * 22)::INT] AS hour, -- pick one of the 22 entries
               floor(random() * 60)::INT AS minute, -- minute 0..59
               random() AS r, -- random number for the status
               random() AS r2 -- second random number for the stadium ramp
        FROM generate_series(1, 30) WHERE d.day > 0 -- 30 rows; "d.day > 0" makes PostgreSQL re-run random() for every day
    ) h -- end of the random part
) g; -- end of the generated rows

-- ---------------------------------------------------------------------
-- Problem reports (current and previous months, for the CSV export)
-- ---------------------------------------------------------------------
INSERT INTO problem_reports (zone_id, user_id, category, description, photo_path, status, created_at) VALUES -- add 10 demo problems
  (1, 2, 'accessible_misuse',  'Car without a disability permit parked on the accessible spot next to the entrance.', NULL, 'open',        now() - INTERVAL '2 hours'), -- recent, open
  (2, 4, 'accessible_blocked', 'Snow pushed onto both accessible spots, they cannot be used.',                        NULL, 'in_progress', now() - INTERVAL '3 days'), -- being handled
  (1, 3, 'broken_meter',       'Ticket machine does not accept cards, only cash works.',                              NULL, 'open',        now() - INTERVAL '1 day'), -- open
  (2, 5, 'broken_meter',       'Ticket machine screen is black, cannot pay at all.',                                  NULL, 'resolved',    now() - INTERVAL '12 days'), -- fixed
  (2, 2, 'unclear_pricing',    'No price list at the entrance of Parking B.',                                         NULL, 'open',        now() - INTERVAL '5 days'), -- open
  (1, 3, 'overcharging',       'Machine charged 2 KM for 40 minutes although the price is 1 KM per hour.',            NULL, 'in_progress', now() - INTERVAL '9 days'), -- being handled
  (4, 4, 'other',              'Ramp was down during the day although there was no match - nobody could park.',      NULL, 'open',        now() - INTERVAL '6 days'), -- open
  (5, 2, 'missing_sign',       'No sign that says whether there is a time limit.',                                    NULL, 'resolved',    now() - INTERVAL '35 days'), -- last month, fixed
  (1, 3, 'accessible_misuse',  'Delivery van parked across the accessible spots during lunch.',                       NULL, 'resolved',    now() - INTERVAL '40 days'), -- last month, fixed
  (2, 4, 'unclear_pricing',    'Not clear whether students pay on weekends.',                                         NULL, 'open',        now() - INTERVAL '45 days'); -- last month, open

-- ---------------------------------------------------------------------
-- One active "leaving now" notice (valid 5 minutes)
-- ---------------------------------------------------------------------
INSERT INTO leaving_notices (zone_id, user_id, created_at, expires_at) VALUES -- add one notice
  (1, 3, now() - INTERVAL '1 minute', now() + INTERVAL '4 minutes'); -- Emir is leaving IUS Parking A

-- ---------------------------------------------------------------------
-- 2.1 demo ramp schedule: one EXAMPLE entry for the stadium (zone 4).
-- The admin replaces it with the real times on the admin page.
-- ---------------------------------------------------------------------
INSERT INTO ramp_schedules (zone_id, weekday, starts_at, ends_at, note) VALUES -- add the example entry
  (4, 7, '14:00', '18:00', 'Primjer / Example'); -- Sunday 14:00-18:00, clearly marked as an example

-- ---------------------------------------------------------------------
-- 2.1 demo alert: shown on every page for the next 7 days.
-- ---------------------------------------------------------------------
INSERT INTO alerts (message, zone_id, starts_at, ends_at, created_by) VALUES -- add the example alert
  ('Demo: ovo je primjer obavijesti općine. / Demo: this is an example announcement from the municipality.', -- the text (both languages, written by the admin)
   4, now(), now() + INTERVAL '7 days', 1); -- about the stadium, from now for 7 days, written by the admin

COMMIT; -- save everything
