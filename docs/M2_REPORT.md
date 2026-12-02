# Milestone 2 — foundation implementation and verification

Status: **COMPLETE — detailed Milestone 2 brief implemented and verified, 14 November 2026 (Asia/Kolkata).** Final checks pass: lint, typecheck, 24 unit tests, four real PostgreSQL integration tests, 16 desktop/mobile browser cases and production builds. Milestone 3 is not started; stop for review. This is a development foundation, not a production-ready marketplace.

## Working result and files

- `apps/web`: responsive branded homepage shell, reusable navigation/footer/container and Button/Input/Card/FormField/loading/error/empty primitives, honest directory/detail/account previews, typed API client and React/Vite/Router SSR. Search and account submission are disabled. The real database-backed check moved to `/dev/diagnostics`, with TanStack Query refresh and safe ready/pending/unavailable states. This page and its data resource are available only in local/test environments. Production Express adapter uses allowlisted logs, safe error events, per-request script nonces/CSP and other headers. All foundation pages are noindex.
- `apps/api`: importable Express app/server, strict per-app config and origin checks, generated request IDs, reusable Zod params/query/body validation, basic rate limiting, redacted structured logging, explicit future-module interfaces and actual Prisma/PG system service/repository. Implemented endpoints are `/health/live`, `/health/ready`, `/api/system/status`, `/api/health` and `/api/v1/health`; no fake business endpoints.
- `apps/api/prisma`: User/UserRole/SystemCheck foundations, additive custom SQL migration for constraints/PostGIS/btree_gist, generated client (ignored) and guarded idempotent development seed. No drop/reset/db-push operation.
- `packages/shared`: strict Zod public health/error/view contracts, safe config validation and request-log metadata; no database client or secrets.
- Root configuration: package/workspace manifests and lockfile, Node/pnpm pins, strict TS, ESLint/Prettier, isolated scripts, Compose/local init SQL, CI source and README. Native helper starts/stops only a marked workspace cluster, leaving installed PostgreSQL services untouched.
- `apps/api/tests`, `packages/shared/src/*.test.ts`, `apps/web/tests`, `tests/e2e` and root runner configs: meaningful unit, real PostgreSQL integration and production browser scenarios. Browser artifacts live in ignored .local/artifacts / playwright-report / test-results.
- Updated AGENTS/PLANS and relevant architecture/data/API/acceptance documents. Archived nine planning/config files and legacy preview are preserved unchanged; source Git initialized locally, no commit/push/remote changes.

## Detailed-brief changes and architecture decisions

The existing narrower M2 foundation was inspected and preserved. The supplied brief expands M2 with UI shells/navigation/components, a typed client, gated diagnostics, rate limiting and reusable request validation. It explicitly permits following approved architecture where its illustrative assumptions differ: Prisma remains in `apps/api/prisma`; `/api` remains canonical. `/api/v1/health` is an implemented compatibility alias and the typed health client's target, without changing the future business API prefix. The requested short preview routes do not replace the planned `/auth/*` or `/professionals` feature flows.

| Created or modified paths for this addendum | Result |
| --- | --- |
| `apps/web/app/components/layout/{site-layout,container}.tsx` | Shared responsive navigation/footer/container; keyboard/Escape focus handling |
| `apps/web/app/components/ui/{input,card,form-field,states}.tsx` | Native semantics, labels/hints/errors, loading/error/empty primitives; existing Button reused |
| `apps/web/app/components/{account-placeholder,feature-placeholder}.tsx` | Truthful disabled account forms and empty directory/detail shells |
| `apps/web/app/routes/{home,gyms,gym-details,trainers,dietitians,login,register}.tsx` | All seven requested route paths including the homepage; no invented data |
| `apps/web/app/root.tsx`, `apps/web/app/routes.ts`, `apps/web/app/styles.css`, `apps/web/app/routes/{status.tsx,system-status.ts}` | Shared layout, route registration, styles and relocated/gated diagnostics |
| `apps/web/app/lib/{api-client,config.server,status.server}.ts` | Validated typed reads, safe errors/timeouts and server-side environment gating |
| `apps/web/{server,validate-env}.mjs`, `apps/web/.env.example` | Production default and per-app environment validation/example |
| `apps/api/src/platform/{rate-limit,validation,config}.ts`, `apps/api/src/app.ts` | Generic Zod request middleware, 120/IP/minute defaults, safe 429/retry headers and configuration bounds |
| `apps/api/src/modules/registry.ts`, `modules/system/routes.ts` | Future module interface/responsibilities and working operational route aliases |
| `apps/api/package.json`, `pnpm-lock.yaml`, `apps/api/.env.example`, `.env.example` | Exact express-rate-limit 8.7.4 dependency, lockfile and nonsecret limiter settings |
| `packages/shared/src/{index,contracts.test}.ts` | Public error/environment contracts and safe request metadata/tests |
| `apps/api/tests/unit/{app,config,validation}.test.ts`, `apps/api/tests/integration/database.test.ts` | Health aliases, rate limits, validation/config and real DB success/failure checks |
| `apps/web/tests/{api-client,components}.test.ts`, `tests/e2e/{foundation,navigation}.spec.ts` | Typed transport/error, rendering, navigation, accessibility and production denial tests |
| `scripts/e2e-web.mjs`, `playwright.config.ts`, `vitest.config.ts` | Isolated production-denial server and test component alias configuration |
| `README.md`, `AGENTS.md`, `PLANS.md`, `docs/{ARCHITECTURE,API,DESIGN_SYSTEM,USER_JOURNEYS,SECURITY,MVP_ACCEPTANCE,M2_REPORT}.md` | Current behavior, boundaries, acceptance and evidence |

No schema/migration, existing private env or historical archive changes were needed for the addendum. Future-module responsibilities are declared in one registry; their routers will be implemented only with approved working slices. The rate limiter uses a per-process memory store; multi-instance hosting requires a shared store and reviewed proxy/route budgets.

## Environment and prerequisites used

Windows workspace, portable **Node 24.22.3**, **pnpm 12.18.0**. The installed global Node 22.14.0 is unchanged. Tools/downloads/generated files are ignored, not application source. Node ZIP matched the official published SHA-256. Official OSGeo PostGIS 3.6.2 pg17 bundle matched its published legacy MD5; independently recorded ZIP SHA-256 is `7ba180ee2a352987b9a2f194673652c59483b55852295ccf401dceccd8765425` (not a publisher SHA-256 assertion).

Docker is unavailable, so actual database tests use a portable copy of installed **PostgreSQL 17.2 + PostGIS 3.6.2** in .tools/postgres and a **new isolated loopback cluster on 55432**. It owns only .local/pg17 via a workspace marker, uses development-only local trust authentication and creates separate fitconnect_local / fitconnect_test databases. Migration identity and read-only development API role differ. Existing installed services/databases were not altered. This is development compatibility evidence, not a claim that the installed 17.2 patch is a current production deployment; approved hosting must use a current patched supported release.

Actual runtime query result: `17.2|3.6.2|fitconnect_runtime|t|f` for server version, PostGIS version, runtime identity, SELECT permission on system_checks and INSERT permission respectively. Thus the API's development role can read but cannot insert into the health table. Extension and migration checks also pass in the isolated test DB.

Private apps/api/.env and apps/web/.env were created from their own examples, with DB port 55432; no root environment inventory is loaded into web. No actual external service keys are required/provided. Google, mail, uploads, auth and marketplace providers are not enabled by the status foundation.

## Exact verification commands

The following PATH prefix selects the isolated tools used for this workspace, without changing global installations:

```powershell
$env:PATH = (Join-Path (Get-Location).Path '.tools\node-v24.22.3-win-x64') + ';' + (Join-Path (Get-Location).Path '.tools') + ';' + $env:PATH
```

Normal Node/pnpm installations at the pinned versions can run the same pnpm commands directly. Commands and results:

| Command | Outcome |
| --- | --- |
| `git init` | PASS — local repository only; no commit/push/remote |
| `pnpm install --frozen-lockfile` | PASS; final `pnpm install --frozen-lockfile --offline` also passes after all dependency changes |
| `pnpm setup:local --database-port 55432` | PASS — two missing private app envs created, no overwrites |
| `powershell -NoProfile -File scripts/start-native-postgres.ps1` | PASS outside sandbox — isolated cluster and fresh local/test DBs/roles |
| `pnpm --filter @fitconnect/shared build` | PASS |
| `pnpm db:generate` | PASS — Prisma 7.10.1 generated ignored client |
| `pnpm db:validate` | PASS |
| `pnpm db:migrate:deploy` | PASS — additive migration, no reset |
| `pnpm db:seed` | PASS — one operational fixture only |
| `pnpm dev` | PASS — bounded startup smoke: API `/api/v1/health` 200, homepage SSR 200, `/dev/diagnostics` real DB connected; only the launched process tree stopped afterward |
| `pnpm exec playwright install chromium` | PASS — Chromium installed for headless QA |
| `pnpm format:check` | PASS — final formatted source/CI/configuration |
| `pnpm lint` | PASS — final source |
| `pnpm typecheck` | PASS — all three workspaces plus E2E/tooling types |
| `pnpm test:unit` | PASS — 24 tests / eight files, including request middleware, rate limits, typed client errors, environment gating and reusable UI |
| `pnpm test:integration` | PASS — four actual PostgreSQL tests; repeat migrations/seeds also pass |
| `pnpm build` | PASS — shared/API + web client/server production builds, no live DB needed during build |
| `pnpm test:e2e` | PASS — 16 tests, eight each at desktop 1440 px and mobile-width 360 px: connectivity/failure/retry, SSR/no-JS/CSP, homepage, navigation, disabled forms and production diagnostics denial |
| `powershell -NoProfile -File scripts/stop-native-postgres.ps1` | PASS — only the marked workspace cluster stopped after QA; data retained, installed services untouched |

Source formatting used `pnpm exec prettier --write apps packages scripts tests "*.json" "*.ts" "*.js" .github/workflows/ci.yml compose.yaml pnpm-workspace.yaml README.md`; targeted write commands formatted changed files again after fixes. The archive/legacy preview are excluded. pnpm 12 allowBuilds is explicitly scoped to native build dependencies. Final frozen installation and all scoped suites passed. Read-only checks also pass for nine archived hashes, unchanged preview, current local document links/fences, absence of server-secret markers in apps/web/build/client, and Git ignoring private env/tool/cluster files. Homepage and diagnostics desktop/mobile screenshots were visually inspected under `.local/artifacts/{home,foundation}-{desktop,mobile}.png`. No horizontal clipping or browser errors were observed in the tested views.

Runtime permission verification command:

```powershell
& .tools/postgres/bin/psql.exe -h 127.0.0.1 -p 55432 -U fitconnect_runtime -d fitconnect_local -At -c "SELECT current_setting('server_version'), postgis_lib_version(), current_user, has_table_privilege(current_user,'system_checks','SELECT'), has_table_privilege(current_user,'system_checks','INSERT');"
```

Other evidence commands: `rg --files apps packages scripts tests infra .github`, `git check-ignore apps/api/.env apps/web/.env .tools/node-v24.22.3-win-x64/node.exe .local/pg17/PG_VERSION`, `git diff --check`, archive `Get-FileHash -Algorithm SHA256` comparisons, and `rg -l 'DATABASE_URL|DIRECT_DATABASE_URL|local_only_change_me|password_hash|postgresql://' apps/web/build/client` (no matches, expected exit 1). Local document validation uses read-only PowerShell over Markdown files selected by `rg --files --hidden -g '*.md'`.

## Coverage, fixes and limits

Unit: shared response leak rejection, origin/config selection, key-only errors, malformed URL handling, unsafe production config, isolated test-target validation, logger redaction, CORS/preflight, error/status/404/body/query validation and safe route-only access metadata. Added local/test versus staging/production diagnostics decisions, rate-limit bounds/429/Retry-After, all Zod request sections/extra-field denial, module interface states, typed client timeout/network/HTTP/JSON/schema/config handling and reusable form/loading/error/empty semantics.

Integration: real PostGIS/btree_gist and migrated tables, persisted fixture via actual repository/API/shared schema, uniqueness/normalization/role FK constraints in rolled-back transactions, real refused-connection readiness failure under a timeout. Runner applies migration twice and seed twice without resets. No SQLite or fabricated DB-success adapter.

Browser: built SSR/hydration at 1440 and 360 px, no horizontal overflow/JS errors, real DB status, pending/disabled refresh and retry, an explicitly mocked browser transport failure/recovery, **a separate real broken-DB API + SSR web instance**, no-JS content, truthful 404/noindex and script-nonce headers. Added homepage SSR, all primary preview links, mobile disclosure/keyboard/Escape focus return, disabled account/search forms, gym-detail shell and a separate APP_ENV=production web instance denying both diagnostics URLs and hiding its link. The transport mock is test-only; the normal and offline test APIs use actual PG connections/refusals.

Addendum fixes: the first formatting check found a newly wrapped test fixture; Prettier corrected it. Initial browser runs found the nested role=status loading indicator obscured the refresh button's accessible name. The component now supports non-announcing content inside buttons while the existing live region announces pending state. A controlled response barrier replaces the timing-dependent delay in the regression test. Final lint/types/unit/build/browser checks pass after this fix; earlier failed runs are superseded, not counted as passes. The normal `pnpm dev` launcher also passed a bounded HTTP/SSR/DB startup smoke; its launched process tree was stopped, leaving no development listener running.

Initial checks found and fixed a raw-URL exception path, strict logger typing, missing E2E DOM types, router isbot declaration and pnpm 12 build-policy settings. Windows sandbox token/filesystem restrictions blocked initdb and build/package locks; required commands were rerun through native approval. Final privacy review replaced default full-URL server logging and added correct Helmet default-src/per-request nonces with strict optional typing; final browser tests verify working hydration without unsafe-inline or console errors. Failed intermediate checks are not reported as passes; final suites supersede those failures. Prettier does not infer an SVG parser, so the authored favicon is excluded from explicit parser commands and browser-tested as an asset.

Known limits: Docker/Compose runtime and remote GitHub Actions have not run here; CI workflow is source-validated locally only. Browser QA uses Chromium desktop/mobile widths, not physical-device Safari or a full manual accessibility audit. No Google/live integrations, accounts, gym discovery, claims/trials/pro bookings, deployment or production-readiness claim. M3 remains unstarted. Test web/API servers were managed and torn down by Playwright; the marked workspace database was stopped after QA and must be started before manual use.

## Manual verification

1. Activate the pinned tools, start the marked local DB, then `pnpm dev`; open http://localhost:5173. Expect the branded homepage shell, disabled search and links to explicitly unfinished gym/professional/account previews.
2. At 360 px, open the menu with keyboard/Enter, Escape back to its trigger and navigate; check disabled login/register fields. Open http://localhost:5173/dev/diagnostics in local/test, confirm real connected status and press Check again. Use the skip link; inspect HTML without JS: service status remains meaningful.
3. Stop only the workspace cluster (or configure a refused local API DB port and restart), verify liveness 200/readiness 503, unavailable UI, then restore and retry. Never stop the user's installed database services.
4. Check only safe route/IDs/result metadata is logged; no query/credentials/raw exceptions. Inspect production client files for DB/auth secret markers. Confirm runtime role cannot write foundation tables.
5. See README for fresh Docker or Windows/direct-PostgreSQL setup, commands and teardown. Review this report, then approve M3 separately.

6. After `pnpm build`, set APP_ENV=production in the web process and run `pnpm --filter @fitconnect/web start`; `/` works but `/dev/diagnostics` and `/resources/system-status` return 404. Restore APP_ENV=local for development.

Recommended M3 scope remains the approved responsive marketing/search UI slice: working manual location and explicit geolocation controls through an unmistakably labeled synthetic provider, error/empty/filter states and coherent public information pages. Google live discovery belongs to M4 and remains blocked until specifically approved prerequisites exist. M3 has not begun.
