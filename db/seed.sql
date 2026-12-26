-- =====================================================================
-- ImalMjesta 2.9 - demo data
--
-- Run AFTER schema.sql (npm run db:reset does both in the right order).
--
-- Area: Ilidža (Sarajevo). Zones 1..6 around the International University of
-- Sarajevo (IUS) and their coordinates come from the project team; zones
-- 7..19 (new in 2.4) and 20..39 (new in 2.5) come from OpenStreetMap, see db/SOURCES.md.
-- Users, reports, the ramp schedule entry and the alert are demo data.
--
-- Demo accounts (passwords are stored as bcrypt hashes below):
--   admin@example.com  / Admin123!   (admin / municipality)
--   amra@example.com   / Demo1234!   (driver, high trust)
--   emir@example.com   / Demo1234!   (driver)
--   lejla@example.com  / Demo1234!   (driver)
--   tarik@example.com  / Demo1234!   (driver, new)
--
-- Used by: scripts/db-reset.js (npm run db:reset) and the API tests in tests/api.
-- Uses: the tables that db/schema.sql has just made.
--
-- How to read this file (every sign is explained in CODE_GUIDE.md):
--   INSERT INTO table (columns) VALUES (...), (...);  = add rows. Inside the
--     brackets the values stand in the SAME ORDER as the names of the columns.
--   'text'     = text stands between single quotes; numbers have no quotes
--   NULL       = "we do not know" or "nothing". It is not the same as 0
--   TRUE/FALSE = yes / no
--   ARRAY['cash','card'] = a list of texts; ARRAY[]::TEXT[] = an empty list
--     (:: says which kind of value it is, TEXT[] = a list of texts)
--   now()      = this moment; INTERVAL '5 minutes' = a length of time, so
--     now() - INTERVAL '5 minutes' = five minutes ago
--   ,  at the end of a line = another row follows;  ; = the command ends here
--
-- IDs are predictable because schema.sql recreates the tables, so the
-- inserts below can refer to zone and user ids directly.
-- =====================================================================

BEGIN; -- starts a transaction: everything below succeeds together or not at all (COMMIT at the end saves it)

-- ---------------------------------------------------------------------
-- Users (id 1 = admin, 2..5 = drivers)
-- ---------------------------------------------------------------------
INSERT INTO users (name, email, password_hash, role, trust_points) VALUES -- add the 5 demo accounts. The columns: shown name, e-mail for the login, hash of the password, role, trust points (server/utils/trust.js turns the points into a level)
  ('Općina Ilidža (admin)', 'admin@example.com', '$2b$12$jZguOzYsN6vELT.pXvJtQ.S6XhkLZupRODWrdJLQUFKdTYf/vjNuK', 'admin',  0), -- id 1: admin, password Admin123!. $2b$12$ = made by bcrypt with 2^12 rounds; the password cannot be read back out of it
  ('Amra Hodžić',           'amra@example.com',  '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 34), -- id 2: high trust, password Demo1234!
  ('Emir Kovačević',        'emir@example.com',  '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 12), -- id 3: reliable
  ('Lejla Begić',           'lejla@example.com', '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 3), -- id 4: new
  ('Tarik Mehić',           'tarik@example.com', '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', 'driver', 0); -- id 5: brand new

-- ---------------------------------------------------------------------
-- Zones (id 1..6). Time limits and accessible spot counts are left empty
-- (NULL): the admin fills in the real values on the admin page.
-- ---------------------------------------------------------------------
INSERT INTO zones (name, area, lat, lng, type, price_per_hour, time_limit_minutes, payment_methods, is_accessible, accessible_spots, has_ramp, payment_note) VALUES -- add the 6 zones (2.2: + payment_note, 2.4: + area). lat, lng = the position on the map; price_per_hour in KM; time_limit_minutes = the longest time one may park
  ('IUS Parking A',                                          'IUS', 43.821975, 18.308192, 'paid', 1.00, NULL, ARRAY['cash','card','ticket_machine'], TRUE,  NULL, FALSE, '1 KM za 1 sat, gotovinom ili karticom na automatu. / 1 KM for 1 hour, cash or card at the ticket machine.'), -- id 1: university lot, 1 KM/h, accessible spots (2.2: payment note from the project team)
  ('IUS Parking B',                                          'IUS', 43.822848, 18.309479, 'paid', 1.00, NULL, ARRAY['cash','card','ticket_machine'], TRUE,  NULL, FALSE, '1 KM za 1 sat, gotovinom ili karticom na automatu. / 1 KM for 1 hour, cash or card at the ticket machine.'), -- id 2: university lot, same rules as A (2.2: payment note from the project team)
  ('Sportsko rekreativni centar Čarli Emir Bogunić parking', 'IUS', 43.822722, 18.311361, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, NULL, FALSE, NULL), -- id 3: free public parking at the sports centre
  ('Stadion FK Igman parking',                               'IUS', 43.821000, 18.306528, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, NULL, TRUE, NULL), -- id 4: free, behind a ramp
  ('Močvara 1',                                              'IUS', 43.822827, 18.305703, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, NULL, FALSE, NULL), -- id 5: free public parking
  ('Močvara 2',                                              'IUS', 43.823528, 18.304361, 'free', 0.00, NULL, ARRAY[]::TEXT[],                       FALSE, NULL, FALSE, NULL); -- id 6: free public parking

-- ---------------------------------------------------------------------
-- 2.4: real parking zones in the rest of Ilidža (id 7..19).
-- Source: OpenStreetMap (© OpenStreetMap contributors, ODbL), read on
-- 21 December 2026. A place is only listed when the sources say that it is
-- public AND whether it is free or paid. Every source is in db/SOURCES.md.
-- Names: OpenStreetMap has no names for these car parks, so they are named
-- after the street or the place next to them.
-- Anything the sources do not say stays empty: price NULL = "not known",
-- no payment methods, no accessible spots, no ramp, no time limit.
-- They get no demo reports, so they start as "unknown".
-- ---------------------------------------------------------------------
INSERT INTO zones (name, area, lat, lng, type, price_per_hour, time_limit_minutes, payment_methods, is_accessible, accessible_spots, has_ramp, payment_note) VALUES -- add the 13 zones, with the same columns in the same order as above
  ('Parking Dr. Mustafe Pintola', 'Pejton', 43.830386, 18.310030, 'paid', NULL, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 7: OSM way 27514500
  ('Parking garaža Butmirska cesta', 'Pejton', 43.831322, 18.309202, 'paid', NULL, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 8: OSM way 177408194 (multi-storey)
  ('Parking uz Terme Ilidža', 'Lužani', 43.828846, 18.309592, 'paid', 1.00, NULL, ARRAY['cash'], FALSE, NULL, FALSE, NULL), -- id 9: OSM way 903825188 (charge 1.00 BAM/hour, cash)
  ('Parking uz bolnicu Medicana', 'Nedžarići', 43.843663, 18.337660, 'paid', NULL, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 10: OSM way 825153716
  ('Parking Velika aleja', 'Lužani', 43.824673, 18.303360, 'paid', NULL, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 11: OSM node 564010991, confirmed by park4night 399255
  ('Parking Termalna rivijera', 'Pejton', 43.828375, 18.312939, 'paid', NULL, NULL, ARRAY['cash'], FALSE, NULL, FALSE, NULL), -- id 12: OSM way 27537149 (cash), confirmed as paid by park4night 387085
  ('Parking Vrelo Bosne', 'Vrelo Bosne', 43.820699, 18.267547, 'paid', NULL, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 13: OSM way 1263579603, confirmed as public by park4night 51958
  ('Parking Ibrahima Ljubovića', 'Pejton', 43.831913, 18.303742, 'free', 0.00, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 14: OSM way 233635946
  ('Parking Mehmeda Mehmedbašića', 'Pejton', 43.831459, 18.304012, 'free', 0.00, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 15: OSM node 683083603
  ('Parking Samira Ćatovića Kobre (uz rijeku)', 'Lužani', 43.830309, 18.302895, 'free', 0.00, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 16: OSM way 679452958
  ('Parking Samira Ćatovića Kobre (uz pumpu Proming)', 'Lužani', 43.829989, 18.296516, 'free', 0.00, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 17: OSM way 462629814
  ('Parking Huseina Đoze', 'Sokolović-kolonija', 43.817606, 18.312997, 'free', 0.00, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL), -- id 18: OSM way 1364098428 (along the street)
  ('Parking Stojčevac', 'Stojčevac', 43.811470, 18.290522, 'free', 0.00, NULL, ARRAY[]::TEXT[], FALSE, NULL, FALSE, NULL); -- id 19: OSM way 176569120

-- 2.5: the other car parks of Pejton, Lužani, the terminal and Sokolović-kolonija (id 20..39).
-- The positions come from OpenStreetMap; the project team confirmed that these car parks exist.
-- 'unknown' = we do not know yet if it is free or paid. See db/SOURCES.md.
INSERT INTO zones (name, area, lat, lng, type, price_per_hour, access) VALUES -- add the 20 zones (the other columns keep their default values)
  ('Parking uz Općinu Ilidža', 'Pejton', 43.829759, 18.311467, 'unknown', NULL, 'public'), -- id 20: OSM way 176203705
  ('Parking uz polikliniku Eurofarm', 'Pejton', 43.830866, 18.310314, 'unknown', NULL, 'public'), -- id 21: OSM way 177408193
  ('Parking ENMON', 'Pejton', 43.830098, 18.312489, 'free', 0.00, 'customers'), -- id 22: OSM way 217108245 (free: project team), customers only (project team)
  ('Parking Edhema Eke Džubura (uz pumpu HIFA-Petrol)', 'Pejton', 43.832624, 18.308457, 'unknown', NULL, 'public'), -- id 23: OSM way 791141672
  ('Parking garaža Rustem-pašina (iznad pijace)', 'Pejton', 43.831915, 18.307868, 'unknown', NULL, 'public'), -- id 24: OSM node 683083618
  ('Parking Mehmeda Mehmedbašića (uz kafić Film)', 'Pejton', 43.831197, 18.305059, 'free', 0.00, 'public'), -- id 25: OSM node 683083611 (free: project team)
  ('Parking Tvornička', 'Pejton', 43.838225, 18.311548, 'unknown', NULL, 'public'), -- id 26: OSM node 914279168
  ('Parking Banjska (uz Ljetnu pozornicu)', 'Lužani', 43.826195, 18.307636, 'unknown', NULL, 'public'), -- id 27: OSM way 1225890002
  ('Parking uz Hotel Bosna', 'Lužani', 43.826545, 18.305038, 'unknown', NULL, 'public'), -- id 28: OSM way 1318843965
  ('Parking Hamze Čelenke', 'Lužani', 43.826385, 18.302083, 'unknown', NULL, 'public'), -- id 29: OSM way 177930143
  ('Parking Hotel Terme', 'Lužani', 43.827101, 18.308133, 'paid', NULL, 'public'), -- id 30: OSM way 172533889 (the project team says: paid, open to everybody)
  ('Parking SSST', 'Lužani', 43.824515, 18.308027, 'paid', NULL, 'public'), -- id 31: OSM way 793104954 (the project team says: paid, open to everybody)
  ('Parking Oaza', 'Lužani', 43.828033, 18.296887, 'free', 0.00, 'customers'), -- id 32: OSM way 733536007 (free: project team), customers only (project team)
  ('Parking Jahiela Fincija', 'Lužani', 43.829795, 18.300974, 'unknown', NULL, 'public'), -- id 33: OSM way 1318843971
  ('Parking Lužanski put (uz MUP Ilidža)', 'Lužani', 43.828975, 18.304074, 'unknown', NULL, 'public'), -- id 34: OSM way 1318843970
  ('Parking Karima Zaimovića', 'Lužani', 43.829447, 18.301059, 'unknown', NULL, 'public'), -- id 35: OSM way 1318843972
  ('Parking Trg rimskih banja', 'Lužani', 43.827710, 18.304681, 'unknown', NULL, 'public'), -- id 36: OSM way 1318843967
  ('Parking Vinka Šamarlića', 'Lužani', 43.828669, 18.301720, 'unknown', NULL, 'residents'), -- id 37: OSM way 1197060482, residents only (note in the OSM record)
  ('Parking Panera', 'Sokolović-kolonija', 43.816076, 18.309390, 'free', 0.00, 'customers'), -- id 38: OSM way 1364102096 (free: project team), customers only (project team)
  ('Parking Huseina Đoze (kod ulice Ibrahima Hafiza Ridžanovića)', 'Sokolović-kolonija', 43.817081, 18.312925, 'unknown', NULL, 'public'); -- id 39: OSM way 183077742

-- ---------------------------------------------------------------------
-- ACTIVE status reports (created in the last 30 minutes).
-- Expected status right after seeding (unless the demo ramp schedule
-- below applies at that moment):
--   1 IUS A full, 2 IUS B free, 3 Čarli crowded, 4 Stadion closed,
--   5 Močvara 1 free, 6 Močvara 2 unknown, 7..39 unknown (no reports)
-- ---------------------------------------------------------------------
INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) VALUES -- add the active reports: which zone, which user, what was seen, when it was sent, when it stops counting (30 minutes later)
  (1, 2, 'full',    now() - INTERVAL '5 minutes',  now() + INTERVAL '25 minutes'), -- Amra: IUS A full
  (1, 3, 'full',    now() - INTERVAL '12 minutes', now() + INTERVAL '18 minutes'), -- Emir: IUS A full
  (1, 4, 'crowded', now() - INTERVAL '20 minutes', now() + INTERVAL '10 minutes'), -- Lejla: IUS A crowded (outweighed)
  (2, 3, 'free',    now() - INTERVAL '8 minutes',  now() + INTERVAL '22 minutes'), -- Emir: IUS B free
  (3, 4, 'crowded', now() - INTERVAL '3 minutes',  now() + INTERVAL '27 minutes'), -- Lejla: Čarli crowded
  (3, 5, 'free',    now() - INTERVAL '4 minutes',  now() + INTERVAL '26 minutes'), -- Tarik: Čarli free (lower weight)
  (4, 2, 'closed',  now() - INTERVAL '15 minutes', now() + INTERVAL '15 minutes'), -- Amra: stadium ramp down
  (5, 5, 'free',    now() - INTERVAL '25 minutes', now() + INTERVAL '5 minutes'); -- Tarik: Močvara 1 free

-- A few recently EXPIRED reports (older than 30 min): they must not count.
INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) VALUES -- add expired reports (expires_at lies in the past, so server/utils/zoneStatus.js leaves them out)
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
SELECT setseed(0.42); -- fixed starting point for random(): from here on the "random" numbers are the same every time

INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) -- add generated history rows: no VALUES here, the SELECT below makes the rows
SELECT g.zone_id, -- random zone 1..6; g is the short name of the generated rows below (2.4: on purpose only the demo zones; the real zones 7..39 get no invented reports)
       g.user_id, -- random driver 2..5
       CASE -- choose the status from the hour, weekday and random numbers. CASE WHEN condition THEN value ELSE other END: the first true condition wins
         WHEN g.zone_id = 4 AND (g.hour < 9 OR g.hour >= 18) AND g.r2 < 0.6 THEN 'closed' -- stadium: ramp often down early/late (before 9 or from 18 on); r2 < 0.6 is true in 60 of 100 cases
         WHEN g.weekend THEN -- Saturday and Sunday: calmer
           CASE WHEN g.r < 0.08 THEN 'full' WHEN g.r < 0.30 THEN 'crowded' ELSE 'free' END -- mostly free: 8 of 100 full, the next 22 crowded, the other 70 free
         WHEN g.hour IN (8, 9, 12, 13, 16, 17) THEN -- weekday rush hours; IN (...) = is the hour one of these?
           CASE WHEN g.r < 0.55 THEN 'full' WHEN g.r < 0.88 THEN 'crowded' ELSE 'free' END -- mostly full or crowded: 55 of 100 full, 33 crowded, 12 free
         ELSE -- other weekday hours
           CASE WHEN g.r < 0.15 THEN 'full' WHEN g.r < 0.45 THEN 'crowded' ELSE 'free' END -- mixed: 15 of 100 full, 30 crowded, 55 free
       END, -- end of the status choice
       g.ts, -- created_at: the generated moment
       g.ts + INTERVAL '30 minutes' -- expires_at: 30 minutes later (already in the past)
FROM generate_series(1, 56) AS d(day) -- generate_series makes the numbers 1 to 56, one row per day: 1 = yesterday ... 56 = eight weeks ago
CROSS JOIN LATERAL ( -- for each day, build 30 reports (56 x 30 = 1680 rows). LATERAL = the inner part may use d.day of the outer part
    SELECT h.zone_id, h.user_id, h.hour, h.r, h.r2, -- pass the random values through
           EXTRACT(ISODOW FROM current_date - d.day) IN (6, 7) AS weekend, -- TRUE on Saturday (6) and Sunday (7). ISODOW = number of the weekday, Monday = 1
           ((current_date - d.day) + make_time(h.hour, h.minute, 0)) AT TIME ZONE 'Europe/Sarajevo' AS ts -- local date + time as a real timestamp
    FROM ( -- the random part
        SELECT 1 + floor(random() * 6)::INT AS zone_id, -- zone 1..6: random() is 0 to 0.999..., * 6 makes 0 to 5.99, floor cuts it to 0..5, 1 + makes 1..6
               2 + floor(random() * 4)::INT AS user_id, -- user 2..5: the same calculation with 4 users, starting at 2
               (ARRAY[7,8,8,8,9,9,10,11,12,12,13,14,15,15,16,16,16,17,17,18,19,20]) -- hours, rush hours appear more often
                   [1 + floor(random() * 22)::INT] AS hour, -- [n] takes entry number n of the list; the first one is number 1 in SQL (in JavaScript it is 0)
               floor(random() * 60)::INT AS minute, -- minute 0..59. ::INT makes it a whole number
               random() AS r, -- random number for the status
               random() AS r2 -- second random number for the stadium ramp
        FROM generate_series(1, 30) WHERE d.day > 0 -- 30 rows; "d.day > 0" makes PostgreSQL re-run random() for every day
    ) h -- end of the random part
) g; -- end of the generated rows

-- ---------------------------------------------------------------------
-- Problem reports (current and previous months, for the CSV export)
-- ---------------------------------------------------------------------
INSERT INTO problem_reports (zone_id, user_id, category, description, status, created_at) VALUES -- add 10 demo problems (2.3: about places only, no photos): zone, user, kind of problem, text, state of the work, when
  (1, 2, 'accessible_blocked', 'Construction fence placed across the accessible spot next to the entrance.',          'open',        now() - INTERVAL '2 hours'), -- recent, open
  (2, 4, 'accessible_blocked', 'Snow pushed onto both accessible spots, they cannot be used.',                        'in_progress', now() - INTERVAL '3 days'), -- being handled
  (1, 3, 'broken_meter',       'Ticket machine does not accept cards, only cash works.',                              'open',        now() - INTERVAL '1 day'), -- open
  (2, 5, 'broken_meter',       'Ticket machine screen is black, cannot pay at all.',                                  'resolved',    now() - INTERVAL '12 days'), -- fixed
  (2, 2, 'unclear_pricing',    'No price list at the entrance of Parking B.',                                         'open',        now() - INTERVAL '5 days'), -- open
  (1, 3, 'broken_meter',       'Ticket machine prints no receipt, so the paid time cannot be shown.',                 'in_progress', now() - INTERVAL '9 days'), -- being handled
  (4, 4, 'other',              'Ramp was down during the day although there was no match - nobody could park.',      'open',        now() - INTERVAL '6 days'), -- open
  (5, 2, 'missing_sign',       'No sign that says whether there is a time limit.',                                    'resolved',    now() - INTERVAL '35 days'), -- last month, fixed
  (1, 3, 'accessible_blocked', 'Waste containers left on the accessible spots after collection.',                     'resolved',    now() - INTERVAL '40 days'), -- last month, fixed
  (2, 4, 'unclear_pricing',    'Not clear whether students pay on weekends.',                                         'open',        now() - INTERVAL '45 days'); -- last month, open

-- ---------------------------------------------------------------------
-- One active "leaving now" notice (valid 5 minutes)
-- ---------------------------------------------------------------------
INSERT INTO leaving_notices (zone_id, user_id, created_at, expires_at) VALUES -- add one notice (server/controllers/leavingController.js makes the real ones)
  (1, 3, now() - INTERVAL '1 minute', now() + INTERVAL '4 minutes'); -- Emir is leaving IUS Parking A

-- ---------------------------------------------------------------------
-- 2.1 demo ramp schedule: one EXAMPLE entry for the stadium (zone 4).
-- The admin replaces it with the real times on the admin page.
-- ---------------------------------------------------------------------
INSERT INTO ramp_schedules (zone_id, weekday, starts_at, ends_at, note) VALUES -- add the example entry. weekday: 1 = Monday ... 7 = Sunday
  (4, 7, '14:00', '18:00', 'Primjer / Example'); -- Sunday 14:00-18:00, clearly marked as an example

-- ---------------------------------------------------------------------
-- 2.1 demo alert: shown on every page for the next 7 days.
-- ---------------------------------------------------------------------
INSERT INTO alerts (message, zone_id, starts_at, ends_at, created_by) VALUES -- add the example alert
  ('Demo: ovo je primjer obavijesti općine. / Demo: this is an example announcement from the municipality.', -- the text (both languages, written by the admin)
   4, now(), now() + INTERVAL '7 days', 1); -- about the stadium, from now for 7 days, written by the admin

COMMIT; -- the end of the transaction that BEGIN started: save everything
