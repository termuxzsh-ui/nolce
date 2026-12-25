# Nolce — Etsy listing workspace

Nolce is a local-first MVP for preparing Etsy listings in batches. Import a CSV, map its columns, review and validate listings, then use a simulated upload queue or copy listing details into Etsy manually.

> **Demo only:** Etsy OAuth and real Etsy publishing are not implemented. Keep `ETSY_MOCK_MODE=true`; mock uploads never create Etsy listings.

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

## Try the workflow

- Choose **Load 10 demo products** to stage example listings, including one deterministic failure (`FAIL-TEST-10`).
- Or choose **Sample CSV** to download a template with the supported columns. CSV descriptions can include commas, quotes, and line breaks.
- Follow the guided steps to review and validate the batch.
- In the automated mock queue, start the queue; `FAIL-TEST-10` always fails. Use **Retry failed only** to test recovery and export the results.
- In **Free fast-copy assist**, copy listing fields one at a time and mark each listing when done.
- Product rows and selected images are kept in the browser's IndexedDB. Column mappings and reusable snippets use localStorage. **Clear session** removes locally staged products and images.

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
4. Trigger the deploy and test the published site. Local products and images remain in each visitor's browser and do not sync between users or devices.

Netlify plan availability and usage limits can change; check its current pricing and quotas before relying on a $0 deployment.

## Project notes

- `src/lib/csv.ts` implements the zero-dependency CSV parser and exporter.
- `src/lib/storage.ts` stores staged products and local image files in IndexedDB.
- `src/lib/session.ts` encrypts Etsy tokens in an HttpOnly AES-256-GCM cookie and requires `SESSION_SECRET` when used.
- `src/lib/etsy/config.ts` contains configurable listing validation and pacing defaults that must be verified against Etsy's current documentation.
- `src/lib/etsy/client.ts` simulates mock uploads. Live API requests are intentionally not implemented.
- The Etsy OAuth start and callback routes are placeholders. Do not set `ETSY_MOCK_MODE=false` until OAuth and live listing creation have been implemented and verified.

Before building live Etsy support, verify Etsy's current OAuth URLs, scopes, PKCE/state requirements, API endpoints, authentication, required listing fields, limits, token refresh behavior, and hosting constraints in the Etsy Developer Portal.

## Checks

```powershell
npm run lint
npm run build
```
