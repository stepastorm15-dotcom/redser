# Redser Messenger backend

Cloudflare Worker + D1 backend for Redser Messenger.

## Implemented in the repository

- Account registration and login with PBKDF2-SHA-256 password hashes.
- Signed, expiring bearer sessions.
- Authenticated public profile and display-name update.
- Search for registered users by public display name or username.
- Per-IP limits for registration/login and per-account limits for search and sending messages.
- One-to-one conversation creation/retrieval, conversation list, message history with stable cursor pagination, and message sending.
- SQL migrations for users, password hashes, rate limits, conversations, and messages.
- Android client methods for account access, search, opening chats, loading messages, and sending messages.

## Not live yet

The Worker has not been deployed and the Android API URL is still a placeholder. Until a Cloudflare D1 database is provisioned, the Worker secret is configured, migrations are applied, and the Worker is deployed, real users on separate devices cannot exchange messages.

The Android app currently refreshes an open conversation periodically; it does not yet use WebSockets or push notifications. Message contents are not end-to-end encrypted. Do not use this as a production messenger for sensitive information.

## Message history pagination

`GET /v1/chats/:id/messages` returns up to 100 messages (50 by default), ordered oldest-first within the page. The response includes `hasMore` and `nextCursor`. When `hasMore` is true, pass both `nextCursor.before` as `before` and `nextCursor.beforeId` as `beforeId` on the next request. The timestamp-and-ID cursor prevents messages with identical timestamps from being skipped. The older timestamp-only `before` parameter remains accepted for compatibility.

## Privacy and discovery

1. Search requires authentication.
2. Search uses public display name and username only.
3. Phone numbers are optional profile information stored locally on the Android device only; the client does not send them to this backend.
4. Phone-number discovery and SMS verification are not implemented. Phone numbers are never returned by search.
5. The client does not upload the device address book.
6. Rate limits are enforced on the server, not trusted to the client.

## Deploy

Follow [DEPLOY.md](./DEPLOY.md). Never commit `SESSION_SECRET`, database credentials, or provider tokens. Replace the placeholder API URL in the Android client only after the Worker has a real deployment URL.

## Before public launch

- Add automated integration tests and test two separate accounts/devices.
- Add account deletion, recovery, session revocation, monitoring, backups, and abuse reporting.
- Add WebSocket or push delivery and robust offline/retry handling.
- Design and audit end-to-end encryption before claiming message confidentiality.
- Review privacy disclosures and data retention.
