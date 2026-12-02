# FitConnect

FitConnect includes a premium homepage and source-aware gym discovery built on React/Vite SSR → Express → PostgreSQL. M4 adds guarded Google Places/geocoding and lazy Google Maps adapters, current details/comparison, radius/known-data filters and location privacy controls. **Live acceptance is blocked: Google credentials and paid-use/map authorization have not been provided.** Errors never substitute fictional listings. M3 remains a separate visibly synthetic local/test preview; staging/production excludes fixture rendering/API endpoints. Accounts and booking remain unavailable. See [M4 evidence and limitations](docs/M4_REPORT.md), [M3 evidence](docs/M3_REPORT.md), [M2 evidence](docs/M2_REPORT.md) and the [execution plan](PLANS.md).

## M4 discovery configuration and preview

Existing private env files are preserved. Add `DISCOVERY_MODE=google` to **apps/web/.env** to make real discovery the default without enabling paid calls. Restart `pnpm dev`, open **http://localhost:5173/gyms?mode=google&q=Rewari** and inspect the honest configuration-error/retry state. API defaults to **http://localhost:4000**; `GET /api/gyms/search?query=Rewari` returns typed 503 until the integration is explicitly enabled. The canonical prefix remains `/api`.

After explicit owner approval only: configure API-only `GOOGLE_PLACES_API_KEY`, optional `GOOGLE_GEOCODING_API_KEY` and `ENABLE_LIVE_PROVIDER_CALLS=true` in **apps/api/.env**. Configure the separate restricted public `VITE_GOOGLE_MAPS_BROWSER_KEY`, `VITE_GOOGLE_MAPS_MAP_ID` and `ENABLE_LIVE_MAPS=true` in **apps/web/.env**. Full account/API/key restriction/quota/mask setup and live verification gates are in [INTEGRATIONS](docs/INTEGRATIONS.md). Never put a server Places key in a VITE variable or enable paid services just to run tests.

For local M3 exploration use `/gyms?mode=demo&q=Bengaluru`; absent DISCOVERY_MODE retains demo only in local/test for backward compatibility. A deterministic M4 HTTP/map fixture is started **only by Playwright** at http://127.0.0.1:4177, with test API http://127.0.0.1:4102. It is labeled TEST and makes no Google calls. `pnpm test:e2e` starts/stops the isolated test servers; it does not leave a public or persistent preview running. Screenshots are in ignored `.local/artifacts/m4-*.png`. Do not set MAPS_TEST_ADAPTER_ENABLED outside tests.

## Toolchain and layout

Node **24.22.3**, pnpm **12.18.0**, PostgreSQL **17**, PostGIS **3.6** and btree_gist. Exact dependency versions are in manifests/lockfile. TypeScript 6 is chosen because the maintained ESLint parser currently supports versions below 6.1; Prisma 7 stable is used while Prisma 8 remains a release candidate.

- `apps/web`: React Router SSR on Vite, premium homepage, native modal navigation/filters, demo search/details/comparison, sample directories, public information/resources, shared UI and local diagnostics.
- `apps/api`: Express, strict config/logging, Zod validation, rate limiting, separate local/test demo discovery adapter, status repository and unchanged Prisma foundation.
- `packages/shared`: browser-safe Zod contracts/config parsing; no ORM or server secrets.
- `tests/e2e`: desktop/mobile Playwright against production builds and isolated test DB.

## Fresh setup (PowerShell or a terminal)

Install the exact Node version using your approved runtime manager. Install/activate pnpm 12.18.0, for example `npm install --global pnpm@12.18.0` if permitted. No global installation is performed automatically by the repository.

```powershell
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm setup:local
docker compose up -d postgres
pnpm --filter @fitconnect/shared build
pnpm db:generate
pnpm db:validate
pnpm db:migrate:deploy
pnpm db:seed
pnpm dev
```

Open **http://localhost:5173**. API: **http://localhost:4000**. Docker setup creates two NEW isolated databases and a read-only development runtime role. Do not point initialization at an existing user/production database. Existing Docker volumes are retained; if an existing volume lacks the test database, inspect it rather than using `down -v` or resetting it. No automatic destructive DB command exists.

`pnpm setup:local` creates only missing `apps/api/.env` and `apps/web/.env`; existing files are preserved. Root `.env.example` is an inventory and is never loaded into the web process. Host variables override app files. The web uses API_ORIGIN, PUBLIC_SITE_URL and APP_ENV; server secrets stay in the API/worker environment. Set APP_ENV=local for development or test for tests. Staging/production return 404 for both diagnostics URLs and hide the footer link. Without APP_ENV, a production process defaults to production and disables diagnostics. Missing/invalid active config fails safely; future provider keys are not required.

`pnpm dev` starts both apps. Individually: `pnpm --filter @fitconnect/api dev` and `pnpm --filter @fitconnect/web dev` in separate terminals after building shared/generated dependencies. The API's canonical prefix remains `/api`; `/api/v1/health` is a compatibility alias requested in the M2 brief. Prisma stays in `apps/api/prisma`, as approved. Health aliases perform real database checks. Basic in-memory rate limiting defaults to 120 requests per IP per 60 seconds, returns standardized 429/Retry-After, and requires a shared store before scaling across instances.

## Windows without Docker

This workspace's QA already staged portable tools without changing global installations. In a new PowerShell terminal for this existing workspace, activate them for that terminal only:

```powershell
$env:PATH = (Join-Path (Get-Location).Path '.tools\node-v24.22.3-win-x64') + ';' + (Join-Path (Get-Location).Path '.tools') + ';' + $env:PATH
```

The ignored portable tools do not travel with a fresh source checkout; use the pinned normal installations and Docker or stage the direct PostgreSQL prerequisites below.

Use a PostgreSQL 17 installation with PostGIS 3.6 and btree_gist, without modifying existing services. For a workspace-owned disposable cluster, stage a portable copy of PostgreSQL 17 `bin`, `lib`, `share` in `.tools/postgres` and merge the official matching PostGIS bundle there, then run:

```powershell
powershell -NoProfile -File scripts/start-native-postgres.ps1
pnpm setup:local --database-port 55432
pnpm --filter @fitconnect/shared build
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:seed
pnpm dev
```

If local env files already exist, update only their database ports to 55432; setup intentionally does not overwrite them. The helper binds **127.0.0.1:55432**, owns `.local/pg17` via a workspace marker, never touches existing services and refuses an unowned data directory. Local native trust authentication is **development-only**. Stop only that cluster with `powershell -NoProfile -File scripts/stop-native-postgres.ps1`.

Alternatively provision fresh local `fitconnect_local` / `fitconnect_test` databases, migration and runtime roles using your normal tooling. `infra/postgres/init.sql` is for a NEW isolated instance only; it grants runtime SELECT defaults in the development database. The migration connection requires extension/schema privileges, while the API's DATABASE_URL uses the read-only runtime role. Never use a production URL for tests or seeds.

## Verify

```powershell
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm db:validate
pnpm db:migrate:deploy
pnpm db:seed
pnpm test:unit
pnpm test:integration
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

The integration runner requires a distinct loopback `*_test` TEST_DATABASE_URL, applies migrations twice, seeds twice and runs actual PostgreSQL constraints/extension/API tests. It never resets a database; uniqueness fixtures run in rolled-back transactions. Browser tests use APIs on 4100/4101 and built web servers on 4173/4174/4175/4176 (healthy/test, failed DB/test, production exclusion and unavailable API). They check demo journeys, account boundaries, SSR/no-JS, five responsive widths, permission denial, real outages and axe accessibility scans. Screenshots are under ignored `.local/artifacts`. Normal development ports remain separate. Scripted API test traffic has a test-only higher limit; runtime defaults and 429 behavior have separate unit coverage.

CI source runs equivalent checks with a fresh PostGIS service. Remote CI is not verified until an actual repository/run exists. Use `pnpm format:check` for formatting; do not format historical archive/preview files.

## Manual verification

1. Start the isolated DB, migrate/seed and run `pnpm dev`; open http://localhost:5173. Search Bengaluru or 560038. Expect clearly labeled synthetic results. A different unsupported city honestly returns no demo matches.
2. At 360/390/768/1024/1440 px, navigate, open mobile filters, try sample price/amenity/equipment filters and reload to verify URL state. Unknown prices never match a price filter. Distance/radius are unavailable because fixtures have no real coordinates. Switch to the non-live map placeholder and back to the list.
3. Open Movement House for missing-fact states. Select up to three gyms; a fourth is refused with feedback. Compare, reload and remove columns. Comparison IDs restore the table via URL; card favorites and selections otherwise clear on reload. Swipe the comparison table horizontally on small screens.
4. Try optional Use my location: permission occurs only on click; success discards coordinates, denial leaves manual search enabled. Search/filter sample trainers/dietitians and open their unverified profile previews. Trial/direction/consultation/onboarding/account submission stays unavailable.
5. Open http://localhost:5173/dev/diagnostics with APP_ENV=local; confirm the real database status and test refresh. Unknown routes/IDs return 404. With APP_ENV=production, built web pages hide synthetic results and deny diagnostics. Existing health routes still check real DB connectivity.
6. Stop only the workspace-owned database or temporarily use a refused local DB port and restart the API: `/health/live` stays 200, readiness/status returns safe 503 and UI explains unavailable. Restore original config/service and retry. The synthetic adapter does not depend on database content.
7. Confirm responses/logs/bundles contain no credentials, raw exceptions, precise user coordinates or confidential bodies. Operational health routes are preserved; M3 adds `/api/demo/gyms`, `/api/demo/gyms/compare` and `/api/demo/gyms/:id` only in local/test. Real business endpoints remain 404.

No real gym/provider data, accounts/sessions, claims/trials, professional verification/bookings or deployment is implemented. M3 adds no database migration or operational marketplace domain. The only new packages are pinned development accessibility tooling (@axe-core/playwright 4.14.0 and matching playwright-core 1.65.0); no new runtime SDK is added. The photo/license register is [ASSETS](docs/ASSETS.md).

Current routes: `/`, `/gyms`, `/gyms/:id`, `/gyms/compare`, `/trainers`, `/dietitians`, `/professionals/:id`, `/resources`, `/resources/:slug`, `/for-gym-owners`, `/about`, `/contact`, `/privacy`, `/terms`, `/login`, `/register`, plus local diagnostics. The preview stays noindex, with route-level SSR metadata and no indexed synthetic gym/location pages. All public information is current development/draft copy, not final marketplace policies.

Stop for review before M4. M4 requires approved Google setup/budget/restricted keys and live checks for real Places/Geocoding/Maps. Demo success does not satisfy those prerequisites.
