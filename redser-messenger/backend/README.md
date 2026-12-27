# Redser Messenger backend

This folder is the starting point for the network backend used by Redser Messenger.

## Current status

- `openapi.yaml` defines the first API contract for health checks, the signed-in profile, user search, and discovery preferences.
- No backend is deployed yet.
- The Android app is not connected to this API yet.
- There is no real account registration, SMS verification, or global user search yet.

## Account and discovery rules

1. A user must be authenticated before searching.
2. Phone-number search requires a verified account and the target user's explicit opt-in.
3. Phone numbers are never included in search responses.
4. Phone discoverability is off by default.
5. Search results expose only a public profile: ID, display name, optional username, and optional avatar.
6. The service must enforce query length limits, result limits, rate limits, and abuse monitoring on the server. Client-side limits are not security controls.
7. Do not upload a device address book. A future contact-matching feature must require a separate, clear permission and use privacy-preserving matching.

## Implementation sequence

1. Choose and provision a hosting/database environment.
2. Implement account registration and secure authentication.
3. Add verified phone ownership and opt-in discovery preferences.
4. Implement the endpoints in `openapi.yaml` and automated tests.
5. Connect the Android search screen to the API with loading, empty, error, and rate-limit states.
6. Add account deletion and data-retention controls before public launch.

## Configuration and secrets

- Never commit database credentials, signing keys, SMS provider credentials, or real phone numbers.
- Use environment secrets in the hosting provider.
- The placeholder API hostname in the OpenAPI file must be replaced only after a real deployment exists.

## Testing

The API contract can be reviewed now, but live integration tests require a deployed backend and test accounts. Do not treat a successful local UI build as proof that network search works.
