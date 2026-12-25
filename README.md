# ImalMjesta

**"Is there a spot?"** A community web app that shows the parking situation around the
**International University of Sarajevo, Ilidža**.

Drivers report whether a parking zone is free, crowded or full, and others see it on the
map. Less circling means less time, fuel and CO₂.

## Features

**For drivers**
- Map of 6 parking zones with status, price and filters, in Bosnian and English
- Status reports that count for 30 minutes
- "I'm leaving now" notices
- Accessible parking spots marked separately
- Reports about broken ticket machines, missing signs and parking misuse, with optional photo
- Trust points that give reliable reporters more weight

**For the municipality**
- Admin page for zones and problem reports
- Statistics with charts and monthly CSV export

**Security**
- Passwords hashed with bcrypt and login in an httpOnly cookie
- Role checks, parameterised SQL queries, input validation, rate limits and security headers

## Built with

| Part | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript, Leaflet, Chart.js |
| Backend | Node.js, Express |
| Database | PostgreSQL |

## Getting started

You need **Node.js 20 or newer** and **PostgreSQL 13 or newer**.
The commands below are for Linux.

**1. Create the database**
```bash
sudo systemctl start postgresql
sudo -u postgres psql -c "CREATE ROLE imalmjesta LOGIN PASSWORD 'your_password';"
sudo -u postgres psql -c "CREATE DATABASE imalmjesta OWNER imalmjesta;"
```

**2. Add your settings**
```bash
mkdir -p "#_NOT_FOR_GITHUB"
cp .env.example "#_NOT_FOR_GITHUB/.env"
```
In the new `.env` file, set `PGPASSWORD` and a long random `JWT_SECRET`. This folder stays
on your computer: git ignores it.

**3. Install, load the demo data and start**
```bash
npm install
npm run db:reset
npm start
```
Open <http://localhost:3000>. `npm run db:reset` deletes existing data in the database.

### Demo accounts

| E-mail | Password | Role |
|---|---|---|
| admin@example.com | Admin123! | Administrator |
| emir@example.com | Demo1234! | Driver |
| lejla@example.com | Demo1234! | Driver |

These passwords are public and meant for local use only.

## Project structure

| Folder | Contents |
|---|---|
| `public/` | Web pages, styles and browser code |
| `server/` | REST API |
| `db/` | Database tables and demo data |
| `scripts/` | Database reset |

## Known limitations

- Statuses are reported by users, so they can be wrong or out of date.
- There is no password reset, account deletion or e-mail verification.
- No automated tests in this version.

## About

A university student project, built in collaboration with [Claude Code](https://claude.com/claude-code).

Map data © OpenStreetMap contributors.
