# ImalMjesta

**"Is there a spot?"** A community web app that shows the parking situation in
**Ilidža, Sarajevo**, including the area around the International University of Sarajevo.

Drivers report whether a parking zone is free, crowded, full or closed, and everybody sees
it at once. Less circling means less time, fuel and CO₂.

## Features

**For drivers**
- Map of 36 parking zones, shown as blue parking signs with a coloured status dot
- In Bosnian and English
- One-tap status reports, "I parked here" and "I'm leaving now"
- Parking timer, favourites, "best spot now" and an arrival forecast
- Notification when a watched zone becomes free (while the app is open)
- Prices, places to pay, accessible spots and ramp schedules where known
- Installable on phones, with a clear offline state
- Dark mode, large text and keyboard shortcuts

**For the municipality**
- Admin page for zones, ramp schedules, announcements and places to pay
- Reports about problems with a place (never about other people)
- Statistics that answer plain questions, such as when it is easiest to park
- Dashboard, problem map and CSV export

**Security**
- Passwords hashed with bcrypt, login in an httpOnly cookie, server-side sessions
- Limits on requests and on wrong passwords
- Parameterised SQL queries, input validation and security headers

## Built with

| Part | Technology |
|---|---|
| Frontend | React, Vite, React Router, Leaflet, Chart.js |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Tests | Node.js test runner |

## Getting started

You need **Node.js 22.12 or newer** and **PostgreSQL 13 or newer**.
Download the project (**Code → Download ZIP** on GitHub, then unzip it, or `git clone`)
and run the commands inside the project folder.

In the commands below, replace `your_password` with a password you choose for the app's
database user.

### 1. Install the programs and create the databases

#### Windows

1. Install **Node.js (LTS)** from <https://nodejs.org>.
2. Install **PostgreSQL** from <https://www.postgresql.org/download/windows/>. The installer
   asks for a password for the `postgres` user. Remember it.
3. Open **Command Prompt** (not PowerShell). To go to the project folder, type `cd `, drag the
   folder into the window and press Enter.
4. Run these one at a time. Each asks for the `postgres` password. If your PostgreSQL version
   is not 18, change the number in the path.

```bat
"C:\Program Files\PostgreSQL\18\bin\psql" -U postgres -c "CREATE ROLE imalmjesta LOGIN PASSWORD 'your_password';"
"C:\Program Files\PostgreSQL\18\bin\psql" -U postgres -c "CREATE DATABASE imalmjesta_final OWNER imalmjesta;"
"C:\Program Files\PostgreSQL\18\bin\psql" -U postgres -c "CREATE DATABASE imalmjesta_final_test OWNER imalmjesta;"
```

#### macOS

With [Homebrew](https://brew.sh) installed, open **Terminal**:

```bash
brew install node postgresql@17
brew services start postgresql@17
"$(brew --prefix postgresql@17)/bin/psql" postgres -c "CREATE ROLE imalmjesta LOGIN PASSWORD 'your_password';"
"$(brew --prefix postgresql@17)/bin/psql" postgres -c "CREATE DATABASE imalmjesta_final OWNER imalmjesta;"
"$(brew --prefix postgresql@17)/bin/psql" postgres -c "CREATE DATABASE imalmjesta_final_test OWNER imalmjesta;"
```

#### Linux

Install Node.js and PostgreSQL, then:

```bash
sudo systemctl start postgresql
sudo -u postgres psql -c "CREATE ROLE imalmjesta LOGIN PASSWORD 'your_password';"
sudo -u postgres psql -c "CREATE DATABASE imalmjesta_final OWNER imalmjesta;"
sudo -u postgres psql -c "CREATE DATABASE imalmjesta_final_test OWNER imalmjesta;"
```

### 2. Add your settings

Windows:

```bat
copy .env.example .env
notepad .env
```

macOS and Linux:

```bash
cp .env.example .env
nano .env
```

Set `PGPASSWORD` to the password from step 1, and `JWT_SECRET` to a random text of at least
32 characters. This command prints one:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Save the file. It stays on your computer: git ignores it.

### 3. Install, load the demo data and start

The same on all three systems:

```bash
npm install
npm run db:reset
npm run build
npm start
```

Open <http://localhost:3000>. To stop the app, press Ctrl+C. `npm run db:reset` deletes
existing data in the database.

For development with automatic reload, use `npm run dev` and open <http://localhost:5173>.

### Demo accounts

| E-mail | Password | Role |
|---|---|---|
| admin@example.com | Admin123! | Administrator |
| emir@example.com | Demo1234! | Driver |
| lejla@example.com | Demo1234! | Driver |

These passwords are public and meant for local use only. Run `npm run accounts:secure`
before putting the app on a server.

## Tests

```bash
npm test
```
62 automated tests cover the rules, the API and the security measures. They use only the
`imalmjesta_final_test` database.

## Project structure

| Folder or file | Contents |
|---|---|
| `client/` | React frontend |
| `server/` | REST API and live updates |
| `db/` | Database tables, demo data and [zone sources](db/SOURCES.md) |
| `scripts/` | Database reset and account security |
| `tests/` | Unit, API and security tests |
| [CODE_GUIDE.md](CODE_GUIDE.md) | Explanation of the code for new readers |

## Configuration files

JSON files cannot contain comments, so they are explained here.

| File | Purpose |
|---|---|
| `package.json` | Project name and version, the `npm` commands (`scripts`), the Node.js version needed, packages the app uses (`dependencies`) and packages used only while developing (`devDependencies`). `type: "module"` enables `import`, and `private: true` prevents publishing to npm. |
| `package-lock.json` | Written by npm. Records the exact version of every installed package. |
| `client/public/manifest.webmanifest` | Tells a phone how to show the installed app: its name, icons, colours, language, start page and full-screen mode. |

## Known limitations

- Statuses are reported by users, so they can be wrong or out of date.
- Prices and rules outside the university area were not checked on site. For 13 zones it is
  not yet known whether parking is free or paid.
- There is no password reset by e-mail and no e-mail verification.
- Not tested on a real phone or in Safari.
- Notifications and timer reminders work only while the app is open.

## About

A university student project, built in collaboration with [Claude Code](https://claude.com/claude-code).

Map data © OpenStreetMap contributors.
