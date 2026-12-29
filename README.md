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
4. The site will be published at https://mr-codelander.github.io/WitchOne-Website/ after GitHub finishes deployment.

## Planned development

- Supabase-backed authentication and account profiles.
- Secure cosmetic ownership and the starter Witch Hat entitlement.
- Cosmetic collection and seasonal releases.
- Client download and release notes integration.

Do not put Supabase service-role keys or other secrets in this public repository or browser code. Account and cosmetic ownership must be enforced by server-side policies (including database Row Level Security).

## License

All rights reserved unless a separate license is added.