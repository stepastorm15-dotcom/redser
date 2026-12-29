# Redser Messenger backend migration

Redser is moving away from Cloudflare Workers and D1. Firebase Authentication and Cloud Firestore are the intended services for account identity and synchronized chat data.

The files in this folder are a legacy API implementation retained temporarily while the Android client is migrated. They are not deployed, must not be deployed, and are not used by the GitHub Pages web messenger.

## Migration status

- Firebase Authentication: Email/Password and Google sign-in are enabled in the Firebase project.
- Firestore: planned data store for user profiles, conversations, and messages; security rules must be configured and tested before real chat data is enabled.
- SMS verification: intentionally excluded.
- Cloudflare Worker/D1: retired; no deployment workflow or Wrangler configuration remains.

Do not put passwords, service-account keys, or private credentials in this repository. Firebase client configuration is not a substitute for Firestore security rules.
