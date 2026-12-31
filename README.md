# WitchOne Website

Official website for WitchOne Client, a Minecraft 1.8.9 client project.

## Website hosting

The static website is currently published with GitHub Pages:
https://the-mrwar.github.io/WitchOneClient/

## Account backend migration

The previous hosted authentication integration has been removed from the website source. The account interface is temporarily paused while the new Cloudflare backend is configured.

Planned infrastructure:
- Cloudflare Workers for the API.
- Cloudflare D1 for user profiles and cosmetic ownership.
- Password hashing and session handling in the Worker (to be implemented before enabling registration).
- Google sign-in is a separate OAuth integration and is not enabled in this starter scaffold.

## Cloudflare setup

1. Create a Cloudflare account and open the dashboard.
2. Create a D1 database named `witchone-db`.
3. Copy the database ID into `wrangler.toml`, replacing `REPLACE_WITH_DATABASE_ID`.
4. From the repository root, run `npx wrangler d1 execute witchone-db --remote --file=./schema.sql`.
5. Deploy the Worker with `npx wrangler deploy`.
6. Test `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/api/health`.
7. Add the final Worker URL to the website API configuration when the authentication endpoints are implemented.

Do not put Cloudflare API tokens, account secrets, session-signing secrets, or other private credentials in this public repository. Use Cloudflare secrets or GitHub Actions secrets when deployment automation is configured.

## Current API scaffold

- `GET /api/health`: reports Worker status and D1 connectivity.
- Other API endpoints are intentionally not enabled yet. Do not collect real user passwords until registration, login, session security, abuse controls, and account recovery have been implemented and tested.

## License

All rights reserved unless a separate license is added.
