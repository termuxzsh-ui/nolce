# Nolce — product listing workspace

Nolce is a local-first product catalog preparation tool. Import a CSV, map its columns, review destination-specific validation, then export Shopify/WooCommerce CSVs or copy Etsy listing details manually.

> **Etsy API status:** Direct Etsy OAuth and live listing creation are not implemented. The Etsy API destination is a Coming Soon preview; the optional mock queue only simulates requests and never creates Etsy listings. Shopify and WooCommerce exports are CSV files for their native importers, not live connections.

## Run locally

Requirements: Node.js and npm.

1. Install the locked dependencies:

   ```powershell
   npm ci
   ```

2. Create your local environment file and set a unique session secret:

   ```powershell
   Copy-Item .env.example .env.local
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

   Paste the generated value after `SESSION_SECRET=` in `.env.local`. This file is ignored by Git; never commit or share it.

3. Start the development server:

   ```powershell
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) and choose **Open your workspace**.

To show the development-only simulated upload queue locally, set
`NEXT_PUBLIC_ETSY_MOCK_UI=true` in `.env.local` as well as keeping
`ETSY_MOCK_MODE=true`. Both settings are required. Leave the mock UI flag off
for a public deployment unless you explicitly want to expose the simulator.

## Try the workflow

- Choose **Load 10 demo products** to stage example listings, including one deterministic mock failure (`FAIL-TEST-10`).
- Or choose **Sample CSV** to download a template with the supported columns. CSV descriptions can include commas, quotes, and line breaks.
- Choose a destination before review: Etsy Fast-Copy, Shopify CSV, WooCommerce CSV, or the Etsy API preview.
- Follow the guided steps to map columns and review destination-specific warnings and errors.
- For Etsy Fast-Copy, copy fields one at a time, track remaining/listed rows, and add locally matched images manually in Etsy.
- For Shopify or WooCommerce, keep the default unpublished/draft setting, download the CSV, and import it through the platform's native importer. Verify current platform requirements before import.
- With both mock flags enabled, the development-only mock queue shows beneath the Etsy API preview. `FAIL-TEST-10` always fails; use **Retry failed only** to test recovery and export its results.
- Product rows and selected images are kept in the browser's IndexedDB. Column mappings and reusable snippets use localStorage. **Clear session** removes locally staged products and images.

## Privacy, terms, and support settings

- The public pages are available at `/privacy` and `/terms`. They describe current behavior; the starter terms are not legal advice and should be reviewed for your jurisdiction before commercial use.
- Set `NEXT_PUBLIC_SUPPORT_EMAIL` to a monitored support inbox before launch. The fallback `support@your-domain.com` is a placeholder and must be replaced.
- `NEXT_PUBLIC_ETSY_API_ENABLED=false` keeps the Etsy API preview marked Coming Soon. Setting it to `true` only turns on a preview label; it does **not** enable real API uploads.
- `NEXT_PUBLIC_ETSY_MOCK_UI=false` hides the development mock queue. To show it, both this flag and server-side `ETSY_MOCK_MODE=true` must be enabled.

## Public GitHub repository

Before uploading, create a **public, empty repository** on GitHub. Do not initialize it with a README, license, or `.gitignore`; this project already has those setup files. From the project directory, run:

```powershell
git init -b main
git add .
git status --short
git diff --cached --name-only
```

Review the staged file list. It must not include `.env.local`, other real environment files, `node_modules`, `.next`, or `.netlify`. Then commit and connect the empty GitHub repository:

```powershell
git commit -m "Prepare Nolce Etsy listing workspace"
git remote add origin https://github.com/<YOUR_USERNAME>/<REPOSITORY_NAME>.git
git push -u origin main
```

Authenticate with GitHub's normal sign-in flow; never put a password, access token, or app secret in a command or source file. `.env.example` contains placeholders only. No license is included; decide on a license before inviting others to reuse the code.

## Deploy a public demo with Netlify

1. Push the project to GitHub using the steps above.
2. In Netlify, import the GitHub repository and let Netlify detect the Next.js framework. Use `npm run build`; do not configure a static export or manually publish the `.next` directory.
3. Add these site environment variables in Netlify:
   - `ETSY_MOCK_MODE` = `true`
   - `SESSION_SECRET` = a newly generated random value (use the PowerShell command above; do not reuse a public or committed value).
   - `NEXT_PUBLIC_ETSY_API_ENABLED` = `false`
   - `NEXT_PUBLIC_ETSY_MOCK_UI` = `false` (set `true` only if you want a public simulator)
   - `NEXT_PUBLIC_SUPPORT_EMAIL` = your monitored support address
4. Trigger the deploy and test the published site. Local products and images remain in each visitor's browser and do not sync between users or devices.

Netlify plan availability and usage limits can change; check its current pricing and quotas before relying on a $0 deployment.

## Project notes

- `src/lib/csv.ts` implements the zero-dependency CSV parser and exporter.
- `src/lib/storage.ts` stores staged products and local image files in IndexedDB.
- `src/lib/session.ts` encrypts Etsy tokens in an HttpOnly AES-256-GCM cookie and requires `SESSION_SECRET` when used.
- `src/lib/etsy/config.ts` contains configurable listing validation and pacing defaults that must be verified against Etsy's current documentation.
- `src/lib/etsy/client.ts` simulates mock uploads. Live API requests are intentionally not implemented.
- The Etsy OAuth start and callback routes are placeholders. Do not set `ETSY_MOCK_MODE=false` until OAuth and live listing creation have been implemented and verified.
- `src/lib/destinations/` contains destination metadata, validation, slug handling, and RFC-4180 CSV exporters. Its provisional marketplace constraints have TODOs to verify against current official documentation.
- Privacy and Terms are starter templates; review the policy date, support address, and legal text before launch.

Before enabling direct Etsy support, confirm commercial-access eligibility and verify Etsy's current OAuth URLs, scopes, PKCE/state requirements, API endpoints, authentication, required listing fields, limits, token refresh behavior, and hosting constraints in the Etsy Developer Portal. Verify current Shopify/WooCommerce CSV headers, status values, variation fields, tag constraints, and file-size limits before relying on production imports.

## Checks

```powershell
npm run lint
npm run build
```
