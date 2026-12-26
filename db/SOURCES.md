# Where the parking zones come from

Checked on **21 December 2026**. This file explains every zone that `seed.sql` creates, so
that anybody can check it again.

**Important:** nobody from the project has visited the 13 new places. The information comes
from the sources below. Signs on the street always win over this app.

## The rules we used

A place was added only when all of these were true:

1. It is inside the municipality of Ilidža (boundary from OpenStreetMap).
2. A source says that the **public** may use it.
3. A source says whether it is **free or paid**.
4. A car park, or parked cars, can be seen at that position on a satellite picture.

What a source does not say is **left empty** in the app ("Price not known", "No limit
entered", "Not entered yet"). Nothing was guessed. The status of a new zone is "Unknown"
until a driver reports it. The generated demo history belongs only to zones 1-6.

## Licence

The positions and details of zones 7-19 are from **OpenStreetMap**,
© OpenStreetMap contributors, available under the Open Database License (ODbL):
<https://www.openstreetmap.org/copyright>. The credit must stay in the app (it is on the map,
in the footer and on the About page). No data was taken from Google Maps. The satellite
pictures (Esri World Imagery) were only looked at, not copied.

## Zones 1-6 (area "IUS")

Entered by the project team in earlier versions and not changed in 2.4: IUS Parking A, IUS
Parking B, the Čarli Emir Bogunić sports centre, the FK Igman stadium, Močvara 1 and Močvara 2.

## Zones 7-19 (new in 2.4)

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

The other new zones have **only one source**, plus the satellite picture.

### Names and areas

Most of these car parks have no official name in the source. The app names them after the
street or the nearest known place. Streets and areas come from OpenStreetMap's address search
(Nominatim). People may use other names, so the admin can change them.

## Places that were left out

OpenStreetMap has 108 car parks in the municipality. Most have no information about
public access or payment, or they are private or only for customers. These were looked at
more closely:

| Record | Why it is not in the app |
|---|---|
| way 88174071 (airport) | OpenStreetMap says free, but the [airport's own price page](https://sarajevo-airport.ba/Page/Parking?navArea=B2C&placementId=485) lists prices |
| way 297759041 (Stup) | last edited in 2014, and only "permissive" access (the owner can close it) |
| node 683083611 | on the satellite picture it is a residential yard, no car park can be seen |
| way 1444726764 | the same place as zone 11 |
| node 683083601 | the same place as zone 14 |
| node 564010997 | nothing about access or payment |

So there are **no zones yet in Stup, Otes and Hrasnica**. The team can visit places there and
add them on the Admin page.

## What to check on site

For each zone 7-19: does it still exist, is it public, free or paid, the price, the time
limit, how to pay, accessible spots, and whether there is a ramp. Enter the result on the
Admin page, change `seed.sql` as well, and write the day of the visit in this file.
