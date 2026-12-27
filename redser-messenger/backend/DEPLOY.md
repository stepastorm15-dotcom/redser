# Deploying the Redser API (Cloudflare Workers + D1)

This is a deployment checklist, not proof of a live deployment. No Cloudflare account, database ID, or production secret is stored in this repository.

## Prerequisites

- A Cloudflare account with Workers and D1 enabled.
- Node.js and npm on the developer's computer.
- Wrangler CLI access to that Cloudflare account.

## First-time setup

Run these commands from this directory:

```sh
npm install
npx wrangler login
npx wrangler d1 create redser-messenger
```

Copy the D1 database ID returned by Cloudflare into `wrangler.toml`, replacing `REPLACE_WITH_CLOUDFLARE_D1_DATABASE_ID`.

Create a long random session secret locally and set it as a Worker secret. Do not commit it:

```sh
openssl rand -base64 48
npx wrangler secret put SESSION_SECRET
```

Apply the schema and deploy:

```sh
npx wrangler d1 migrations apply redser-messenger --remote
npx wrangler deploy
```

After deployment, test `GET /health`. Configure HTTPS only; never use a plain HTTP production endpoint.

## Optional GitHub Actions deployment

The repository includes a manual workflow named **Deploy Redser Messenger API**. Before running it, add these repository Actions secrets in GitHub:

- `CLOUDFLARE_API_TOKEN` — a scoped Cloudflare API token with permission to deploy Workers and manage the named D1 database.
- `CLOUDFLARE_ACCOUNT_ID` — the Cloudflare account ID.

The D1 database ID must already be set in `wrangler.toml`, and `SESSION_SECRET` must already be configured as a Worker secret. Then run the workflow manually from the Actions tab. Do not put these secrets in source files or commit them.

## Connect the Android client

After a successful deployment, replace `https://YOUR-WORKER.workers.dev` in `app/src/main/java/com/redser/messenger/RedserApi.kt` with the exact HTTPS Worker URL. Then build and test the Android app.

The current Android search client expects an access token under the local preference key `redser_api_token`. A proper sign-in screen and secure Android Keystore-backed token storage are still required before real users can sign in from the app. Do not manually distribute tokens or place them in source code.

## Current limitations before public launch

- The API currently supports username/password registration and login; SMS ownership verification is not implemented.
- User search supports public display names and usernames only. Phone-number discovery is intentionally disabled.
- Passwords are stored as PBKDF2 hashes; session tokens are signed and expire after seven days.
- API request limits are stored in D1. A production launch should additionally configure platform-level abuse protection, monitoring, backups, account recovery, account deletion, and privacy/legal disclosures.
- Chat delivery, group sync, channels, media, and calls are not implemented by this API.
