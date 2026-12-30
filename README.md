# WitchOne Website

The official WitchOne project website — a dark, witch-fantasy landing page for the Minecraft 1.8.9 client.

## Current status

This is the initial static website foundation. It includes a responsive landing page, project feature overview, cosmetics preview, and a download section that clearly indicates the public release is not available yet.

## Local preview

Open `index.html` in a browser, or serve this directory with any static HTTP server.

## GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose branch **main** and folder **/(root)**, then save.
4. The site will be published at https://the-mrwar.github.io/WitchOneClient/ after GitHub finishes deployment.

## Planned development

- Firebase Authentication with email/password registration, sign-in, email verification and password reset.
- Firestore user profile documents protected by the included security rules.
- Secure cosmetic ownership and the starter Witch Hat entitlement.
- Cosmetic collection and seasonal releases.
- Client download and release notes integration.

The Firebase web configuration in `assets/js/main.js` is a public client configuration, not an admin credential. Never commit Firebase service-account JSON, private keys, or other server credentials. Apply `firestore.rules` in Firebase Console → Firestore Database → Rules before using the account system. The rules restrict each user to their own profile document. Do not trust client-written cosmetic ownership; grant or revoke cosmetics only through a trusted server/admin process.

## License

All rights reserved unless a separate license is added.
