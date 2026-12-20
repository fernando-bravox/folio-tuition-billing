# Folio · Tuition billing

**Next.js · React · Node.js · PostgreSQL**

Create, edit and delete invoice drafts. Issue a draft to give it a permanent invoice number. Once issued, an invoice can be paid or voided. Paid records remain in the ledger.

[Open application ↗](https://fernando-bravox.github.io/fernando-bravox/folio.html) · [Portfolio](https://fernando-bravox.github.io/fernando-bravox/)

![Folio application](preview.jpg)

## Workflow

Add credit, issue invoices, settle balances or void unpaid items. The interface starts in English. Choose ES for Spanish or EN to switch back. The browser remembers your selection.

Download [index.html](https://github.com/fernando-bravox/folio-tuition-billing/raw/refs/heads/main/index.html) and open it locally in a desktop browser. The standalone application saves changes in browser storage and uses fictional data. The API edition runs separately.

## Server edition

Use Node.js 24. Run the following from this repository.

```sh
npm ci
npm test
npm run build
npm start -- -H 127.0.0.1
```

Open http://127.0.0.1:3000. Run `npm run offline` to regenerate the standalone file. The server persists workspace records in embedded PostgreSQL (PGlite) under `data/workspace.pgdata` by default. Set DATABASE_URL to use an external PostgreSQL instance instead.

## Accounts and local deployment

Register on the server application's sign-in screen; users are isolated by UUID. Passwords use salted scrypt hashes, sessions are stored as token hashes in SQLite, and the account screen supports profile edits, password changes, recent activity and sign-out. The existing static portfolio preview remains separate and uses fictional browser-local records only.

No paid database or cloud service is required. Node.js 24 includes SQLite; the first startup creates `data/accounts.sqlite` and `data/workspace.pgdata`. The schema and initialization code are in `app/auth.js` and `app/store.js`; do not commit live databases. Copy the entire data directory while the server is stopped to back up the local installation. Configure `APP_DATA_DIR` to a persistent mounted directory for container deployment. For HTTPS set `COOKIE_SECURE=true` and `APP_ORIGIN=https://your-host`. Use a single server instance for the embedded databases and a reverse proxy with HTTPS and request limits. No email delivery or password reset service is configured. Account tests: `node --test tests/auth.mjs`. Existing sample data remains fictional; no payment gateway is connected.
