# Where the parking zones come from

Checked on **21 December 2026**. This file explains every zone that `seed.sql` creates, so
that anybody can check it again.

**Important:** prices and rules were not checked on site. The information comes from the
sources below. Signs on the street always win over this app.

## The rules we used

**Zones 7-19 (version 2.4):** a place was added only when all of these were true:

1. It is inside the municipality of Ilidža (boundary from OpenStreetMap).
2. A source says that the **public** may use it.
3. A source says whether it is **free or paid**.
4. A car park, or parked cars, can be seen at that position on a satellite picture.

What a source does not say is **left empty** in the app ("Price not known", "No limit
entered", "Not entered yet"). Nothing was guessed. The status of a new zone is "Unknown"
until a driver reports it. The generated demo history belongs only to zones 1-6.

**Zones 20-39 (version 2.5):** every other car park that OpenStreetMap shows in Pejton, Lužani,
around the tram and bus terminal and in Sokolović-kolonija. OpenStreetMap often does not say
who may park there or if it is paid, so these rules are different:

1. A member of the project team, who knows these areas, confirmed on 21 December 2026 that the
   car parks there are real and can be used.
2. If nobody knows yet whether a place is free or paid, the app says "Free or paid: not known".
   The team will add this later.
3. Places only for customers or residents are marked, and "Best spot now" never suggests them.

## Licence

The positions and details of zones 7-39 are from **OpenStreetMap**,
© OpenStreetMap contributors, available under the Open Database License (ODbL):
<https://www.openstreetmap.org/copyright>. The credit must stay in the app (it is on the map,
in the footer and on the About page). No data was taken from Google Maps. The satellite
pictures (Esri World Imagery) were only looked at, not copied.

## Zones 1-6 (area "IUS")

Entered by the project team in earlier versions and not changed in 2.4: IUS Parking A, IUS
Parking B, the Čarli Emir Bogunić sports centre, the FK Igman stadium, Močvara 1 and Močvara 2.

## Zones 7-19 (added in 2.4)

"Edited" is the day the OpenStreetMap record was last changed. An old date means a higher
chance that something is different today.

| Id | Name in the app | Area | Type | Price | OpenStreetMap record | What the record says | Edited |
|---|---|---|---|---|---|---|---|
| 7 | Parking Dr. Mustafe Pintola | Pejton | paid | not known | [way 27514500](https://www.openstreetmap.org/way/27514500) | access=yes, fee=yes | 2026-07-11 |
| 8 | Parking garaža Butmirska cesta | Pejton | paid | not known | [way 177408194](https://www.openstreetmap.org/way/177408194) | access=yes, fee=yes, multi-storey | 2021-03-03 |
| 9 | Parking uz Terme Ilidža | Lužani | paid | 1.00 KM per hour | [way 903825188](https://www.openstreetmap.org/way/903825188) | access=yes, fee=yes, charge=1.00 BAM/hour, cash | 2024-09-27 |
| 10 | Parking uz bolnicu Medicana | Nedžarići | paid | not known | [way 825153716](https://www.openstreetmap.org/way/825153716) | access=yes, fee=yes | 2022-03-10 |
| 11 | Parking Velika aleja | Lužani | paid | not known | [node 564010991](https://www.openstreetmap.org/node/564010991) | access=yes, fee=yes | 2021-03-04 |
| 12 | Parking Termalna rivijera | Pejton | paid | not known | [way 27537149](https://www.openstreetmap.org/way/27537149) | access=yes, cash (no fee tag) | 2023-08-31 |
| 13 | Parking Vrelo Bosne | Vrelo Bosne | paid | not known | [way 1263579603](https://www.openstreetmap.org/way/1263579603) | fee=yes, along the street (no access tag) | 2024-03-17 |
| 14 | Parking Ibrahima Ljubovića | Pejton | free | free | [way 233635946](https://www.openstreetmap.org/way/233635946) | access=yes, fee=no | 2021-02-18 |
| 15 | Parking Mehmeda Mehmedbašića | Pejton | free | free | [node 683083603](https://www.openstreetmap.org/node/683083603) | access=yes, fee=no | 2021-02-18 |
| 16 | Parking Samira Ćatovića Kobre (uz rijeku) | Lužani | free | free | [way 679452958](https://www.openstreetmap.org/way/679452958) | access=yes, fee=no | 2021-03-04 |
| 17 | Parking Samira Ćatovića Kobre (uz pumpu Proming) | Lužani | free | free | [way 462629814](https://www.openstreetmap.org/way/462629814) | access=yes, fee=no | 2021-03-04 |
| 18 | Parking Huseina Đoze | Sokolović-kolonija | free | free | [way 1364098428](https://www.openstreetmap.org/way/1364098428) | access=yes, fee=no, along the street | 2025-03-02 |
| 19 | Parking Stojčevac | Stojčevac | free | free | [way 176569120](https://www.openstreetmap.org/way/176569120) | access=yes, fee=no | 2026-04-06 |

### A second source

| Id | Source | What it adds |
|---|---|---|
| 11 | [park4night 399255](https://park4night.com/en/place/399255) | also describes a car park here |
| 12 | [park4night 387085](https://park4night.com/en/place/387085) | visitors say it is paid (missing in OpenStreetMap). They name different prices, so the price stays empty. |
| 13 | [park4night 51958](https://park4night.com/en/place/51958) | says it is public and paid (public access is missing in OpenStreetMap) |

The other zones from 2.4 have **only one source**, plus the satellite picture.

### Names and areas

Most of these car parks have no official name in the source. The app names them after the
street or the nearest known place. Streets and areas come from OpenStreetMap's address search
(Nominatim). People may use other names, so the admin can change them.

## Zones 20-39 (new in 2.5)

All positions are from OpenStreetMap, read on 21 December 2026.

| Id | Name in the app | Area | Free or paid | Who may park | OpenStreetMap record | What the record says | Edited |
|---|---|---|---|---|---|---|---|
| 20 | Parking uz Općinu Ilidža | Pejton | not known | everybody | [way 176203705](https://www.openstreetmap.org/way/176203705) | only "parking" | 2012-08-15 |
| 21 | Parking uz polikliniku Eurofarm | Pejton | not known | everybody | [way 177408193](https://www.openstreetmap.org/way/177408193) | parking=surface | 2025-02-12 |
| 22 | Parking ENMON | Pejton | free | customers only | [way 217108245](https://www.openstreetmap.org/way/217108245) | name=ENMON | 2019-10-09 |
| 23 | Parking Edhema Eke Džubura (uz pumpu HIFA-Petrol) | Pejton | not known | everybody | [way 791141672](https://www.openstreetmap.org/way/791141672) | access=yes; parking=surface | 2021-03-05 |
| 24 | Parking garaža Rustem-pašina (iznad pijace) | Pejton | not known | everybody | [node 683083618](https://www.openstreetmap.org/node/683083618) | access=yes; parking=multi-storey | 2021-03-05 |
| 25 | Parking Mehmeda Mehmedbašića (uz kafić Film) | Pejton | free | everybody | [node 683083611](https://www.openstreetmap.org/node/683083611) | access=yes; fee=no; parking=surface | 2021-03-04 |
| 26 | Parking Tvornička | Pejton | not known | everybody | [node 914279168](https://www.openstreetmap.org/node/914279168) | only "parking" | 2010-09-16 |
| 27 | Parking Banjska (uz Ljetnu pozornicu) | Lužani | not known | everybody | [way 1225890002](https://www.openstreetmap.org/way/1225890002) | only "parking" | 2025-06-20 |
| 28 | Parking uz Hotel Bosna | Lužani | not known | everybody | [way 1318843965](https://www.openstreetmap.org/way/1318843965) | only "parking" | 2025-06-20 |
| 29 | Parking Hamze Čelenke | Lužani | not known | everybody | [way 177930143](https://www.openstreetmap.org/way/177930143) | only "parking" | 2012-08-26 |
| 30 | Parking Hotel Terme | Lužani | paid | everybody | [way 172533889](https://www.openstreetmap.org/way/172533889) | access=customers; fee=no; parking=surface; wheelchair=yes | 2025-06-19 |
| 31 | Parking SSST | Lužani | paid | everybody | [way 793104954](https://www.openstreetmap.org/way/793104954) | access=private; fee=yes | 2025-06-20 |
| 32 | Parking Oaza | Lužani | free | customers only | [way 733536007](https://www.openstreetmap.org/way/733536007) | access=customers; fee=no; parking=surface | 2021-03-04 |
| 33 | Parking Jahiela Fincija | Lužani | not known | everybody | [way 1318843971](https://www.openstreetmap.org/way/1318843971) | only "parking" | 2024-09-27 |
| 34 | Parking Lužanski put (uz MUP Ilidža) | Lužani | not known | everybody | [way 1318843970](https://www.openstreetmap.org/way/1318843970) | only "parking" | 2024-09-27 |
| 35 | Parking Karima Zaimovića | Lužani | not known | everybody | [way 1318843972](https://www.openstreetmap.org/way/1318843972) | only "parking" | 2024-09-27 |
| 36 | Parking Trg rimskih banja | Lužani | not known | everybody | [way 1318843967](https://www.openstreetmap.org/way/1318843967) | only "parking" | 2024-09-27 |
| 37 | Parking Vinka Šamarlića | Lužani | not known | residents only | [way 1197060482](https://www.openstreetmap.org/way/1197060482) | access:note=stanari; capacity=20; parking=surface; surface=asphalt | 2024-04-24 |
| 38 | Parking Panera | Sokolović-kolonija | free | customers only | [way 1364102096](https://www.openstreetmap.org/way/1364102096) | fee=no; operator=Panera; operator:type=private | 2025-03-02 |
| 39 | Parking Huseina Đoze (kod ulice Ibrahima Hafiza Ridžanovića) | Sokolović-kolonija | not known | everybody | [way 183077742](https://www.openstreetmap.org/way/183077742) | parking=surface | 2021-01-28 |

### Where the project team knows more than the map

| Id | OpenStreetMap | Project team (21 December 2026), used in the app |
|---|---|---|
| 22 ENMON | nothing about payment | free, customers only |
| 25 Mehmeda Mehmedbašića | free | free (confirmed; on the satellite picture it looks like a yard) |
| 30 Hotel Terme | customers only, no fee | **paid, everybody may park** |
| 31 SSST | private, paid | **paid, everybody may park** |
| 32 Oaza | customers only, free | free, guests only |
| 38 Panera | free, private operator | free, customers only |

### Please check these first

- **37 Vinka Šamarlića:** the record has the note "stanari" (residents), so the app says
  "Residents only". If everybody may park there, change it on the Admin page.
- **26 Tvornička:** the record is from 2010, and the satellite picture shows only a large bare
  plot with a few cars.
- **29, 33 and 35** (Hamze Čelenke, Jahiela Fincija, Karima Zaimovića) lie between apartment
  buildings. Check that they are not only for residents.
- **30 Hotel Terme** is also marked as wheelchair accessible in OpenStreetMap. The app does not
  claim accessible spots, because the number and the signs are not known.

## Places that were left out

OpenStreetMap has 108 car parks in the municipality. The ones outside the four areas of 2.5
mostly have no information about public access or payment. These were looked at more closely:

| Record | Why it is not in the app |
|---|---|
| way 88174071 (airport) | OpenStreetMap says free, but the [airport's own price page](https://sarajevo-airport.ba/Page/Parking?navArea=B2C&placementId=485) lists prices |
| way 297759041 (Stup) | last edited in 2014, and only "permissive" access (the owner can close it) |
| node 11159733634 (Butmirska cesta) | only for the student dormitory (project team) |
| way 1444726764 | the same place as zone 11 |
| node 683083601 | the same place as zone 14 |
| node 564010997 | nothing about access or payment |

So there are **no zones yet in Stup, Otes and Hrasnica**. The team can visit places there and
add them on the Admin page.

## What to check on site

For each zone 7-39: does it still exist, is it public, free or paid, the price, the time
limit, how to pay, accessible spots, and whether there is a ramp. Enter the result on the
Admin page, change `seed.sql` as well, and write the day of the visit in this file.
