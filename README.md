# Fixer Finder

Santa Clara County-only pre-foreclosure MVP built with Next.js and TypeScript.

## What is implemented

- Public ZIP-based search UI
- `POST /api/search` for pre-foreclosure property search
- Property detail pages and `GET /api/properties/:id`
- Internal admin QA page for quarantined records and ingestion runs
- Weekly cron target at `/api/internal/ingest`
- Postgres-ready schema with a sample-data fallback so the app runs immediately

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Try sample Santa Clara County ZIPs:

- `95112`
- `95050`
- `94086`

## Environment

Copy `.env.example` and set values as needed:

```bash
DATABASE_URL=
INGESTION_SECRET=
```

- Leave `DATABASE_URL` empty to use the built-in demo dataset.
- Set `INGESTION_SECRET` before exposing the ingestion route in non-local environments.

## Database

The schema lives in [`db/schema.sql`](./db/schema.sql) and defines:

- `properties`
- `property_addresses`
- `foreclosure_events`
- `ingestion_runs`

## Ingestion

`/api/internal/ingest` supports:

- `GET` for a protected dry-run summary used by the weekly cron
- `POST` with vendor-shaped raw records for validation and ingestion-run recording

The current implementation validates and summarizes incoming records. Persistence hooks are intentionally minimal until a real Santa Clara vendor feed is wired.

## Tests

```bash
npm run test
```
