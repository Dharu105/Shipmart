# ShipSmart 360

Courier and logistics management for Indian delivery teams: booking, dispatch, a driver portal,
hub operations, tracking and tamper-evident proof of delivery.

Built with Next.js 16, Postgres (Drizzle ORM) and Better Auth.

## Run it locally

```bash
npm ci
cp .env.example .env.local     # set DATABASE_URL and BETTER_AUTH_SECRET
npm run db:migrate             # creates the tables
npm run dev
```

Without `SMTP_HOST`, a development server prints sign-in codes and other emails to its terminal.

## Deploy on Vercel

1. Add the settings from `.env.example`. `DATABASE_URL`, `BETTER_AUTH_SECRET` and the SMTP
   settings are required. Without them the app shows a "Setup needed" page or can't send codes.
2. Deploy. A production build creates or updates the database tables first (`vercel-build`).
   Preview builds leave the database alone unless `MIGRATE_ON_PREVIEW=1`.
3. Open the site, create an account, enter the emailed code and set up your company.

Settings → Integrations in the app shows which optional services are configured.

**Region.** `vercel.json` runs the server in Dublin (`dub1`), next to this project's Supabase
database in Ireland. If you move the database, change `regions` to match (for example `bom1` for
Mumbai). A distant database makes every page slow.

**Public tracking links.** Emailed links open `/track/<id>` without signing in, so the production
site must be publicly reachable (not behind Vercel Deployment Protection).

**Email.** Any SMTP service works. For Gmail, use an app password, not your account password.

**Google sign-in.** Create an OAuth client in Google Cloud Console and add
`https://<your-domain>/api/auth/callback/google` as an authorised redirect URI.

**Supabase connection string.** On Vercel, press **Connect** in Supabase and copy the
**Transaction pooler** string (port 6543). The direct `db.<project>.supabase.co` address is
IPv6-only unless you pay for the IPv4 add-on, and Vercel can't reach it.

**Supabase certificate errors.** If the app can't connect because of a self-signed certificate,
add `?uselibpqcompat=true&sslmode=require` to `DATABASE_URL`. The connection stays encrypted but
the server certificate isn't checked.

## Accounts and roles

Each company's data is visible only to its own members. The person who creates the company is the
owner; others join by email invitation.

| Role | Can do |
|---|---|
| Owner | Everything, including changing roles and removing members |
| Manager | Company settings, rate card, hubs, drivers, invitations |
| Operations staff | Bookings, dispatch, hubs, exceptions |
| Driver | Their own pickups and deliveries only |

Every sign-in, with a password or Google, must be confirmed with a 6-digit emailed code.

## What the "smart" features are

- **Autopilot** and **Readiness** follow fixed rules (distance by city and PIN code, hub, spare
  capacity). They are not machine-learning models.
- **Delivery Intelligence** and **Reports** are calculated from your own shipments.
- The **route map** is a schematic from city positions and hub scans, not live GPS.
- **Courier updates** come from Ship24 when a shipment has a courier tracking number. They refresh
  on request and once a day.

## TrustProof

Each history entry is signed together with the one before it. The app reports a record as altered
if history entries, the proof of delivery or the parcel's status are changed directly in the
database. It does not cover other fields such as the address or price, and anyone holding both the
database and `TRUSTPROOF_SECRET` could re-sign records.

## Pricing

Each company edits its rate card in Settings. New companies start with example rates, so **set
your own before taking bookings**.

## Upgrading from the earlier demo

The app now uses new tables. Data in the old `shipments`, `drivers`, `exceptions` and
`notifications` tables is not copied across, and those tables are left untouched.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run db:generate` | Create a migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run typecheck` / `npm run lint` | Checks |
