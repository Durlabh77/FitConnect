# FitConnect Milestone 4 implementation report

Date: 1 December 2026, Asia/Kolkata. **Implementation and offline checks VERIFIED; overall M4 live acceptance remains BLOCKED.** No Google credentials, paid requests, account/billing activation, live map use or deployment were authorized. No paid calls were executed. This report does not certify a production-ready marketplace. M5 is not approved or started.

## Delivered behavior

- Google Places API (New) provider: Nearby Search, Text Search with explicit supported continuation, current Place Details and opt-in photo media. Exact field masks, current types, strict Zod input/upstream/output validation, identity checks and safe source-labeled nullable DTOs.
- India manual location resolution through Geocoding, explicit candidate choice/approximate centers and 2/5/10/15/20 km radii. Browser geolocation only after click, validated coordinates, recoverable permission/unavailable/timeout states and manual fallback. No guessed coordinates.
- Existing premium discovery UI reused: real-mode cards, known rating/type/open-now filters, approximate distance/rating sorting over the returned sample, incomplete-coverage notices, cancellation/debouncing and honest configuration/quota/network/empty/retry states. No stock photography presented as actual provider premises.
- Lazy Google-compatible map with separate activation, advanced markers, bounds, card/marker synchronization, selected summary, mobile list/map toggle, auth/load error handling and listener cleanup. Google SDK lifecycle tested through a local double only. Test marker UI is explicitly synthetic and never uses real tiles.
- Current external detail route and comparison of up to three external IDs, unavailable-place handling, missing values, source/time/official branding, author/third-party credits, directions and optional photos. No invented price, equipment, credentials, facilities or inventory. Nonpartners cannot request trials.
- Separate read-only owned-catalog boundary with exact-ID deduplication and validated published/verified enrichment tests. The default repository is empty: no actual owned catalog exists yet. No Prisma schema, migrations or new runtime dependencies were introduced.
- Explicit server/API and browser/map gates, per-process rate/minute/concurrency budgets, safe timeout/retry/circuit/Retry-After behavior, active-call coalescing and aggregate usage counters. No provider payload or precise location is persisted/logged. Automated runners forcibly disable live keys/flags even if future private env files enable them.
- Updated current privacy/terms drafts, provider setup/mask/billing inventory, environment examples and architecture/API/acceptance documentation. Existing M2 status/PostgreSQL and M3 synthetic UI are preserved.

## Changed/new files

The checkout has no baseline commit, so Git reports existing source as untracked; this inventory describes M4 edits rather than claiming a meaningful `git diff` against M3.

| Area | Files |
| --- | --- |
| Shared contracts | `packages/shared/src/places.ts`, `places.test.ts`, `index.ts`; shared error-code contract |
| API domain | `apps/api/src/modules/gym-discovery/{routes,service,repository,inflight}.ts`; `providers/{places-provider,google-places.provider,http}.ts` |
| API wiring/config | `apps/api/src/app.ts`, `platform/{config,errors}.ts`, `modules/registry.ts`, `apps/api/.env.example` |
| API tests/fixtures | `apps/api/tests/unit/{places-provider,live-discovery,discovery}.test.ts`; `tests/fixtures/{google-http,places-server}.ts` |
| Web live feature | `apps/web/app/features/live-discovery/{client,context,page,details,comparison,google-maps}.ts[x]` |
| Web components | `components/gyms/{external-gym-card,google-map,provider-attribution}.tsx`; `components/search/location-search.tsx`; `components/home/{hero,featured-gyms}.tsx`; comparison context |
| Web routing/config | `apps/web/app/root.tsx`, `routes.ts`, `routes/{gyms,gym-details,compare,home,information}.tsx`, `routes/{discovery-resource,maps-config}.ts`, `lib/{api-client,config.server}.ts`, `live-discovery.css`; `apps/web/{server,validate-env}.mjs`, `.env.example` |
| Attribution | `apps/web/public/images/google-maps-attribution-white.svg` (unmodified official asset, SHA in ASSETS) |
| Browser/test runners | `tests/e2e/places.spec.ts`, updated production assertion in `navigation.spec.ts`; `playwright.config.ts`; `scripts/{e2e-places,e2e-web,lib}.mjs`; web component-test provider wrapper |
| Docs/config inventory | `AGENTS.md`, `PLANS.md`, `.env.example`, `README.md`; `docs/{PRD,ARCHITECTURE,DATABASE,API,DESIGN_SYSTEM,SECURITY,INTEGRATIONS,MVP_ACCEPTANCE,ASSETS,M4_REPORT}.md` |

Private app `.env` files, archive/legacy preview, database schema/applied SQL, package manifests and lockfile are preserved. No commit/push, global tool change or external message was made.

## Routes and database

Canonical **/api**, preserving the existing approved convention. The brief's assumed `/api/v1` business prefix was not introduced; `/api/v1/health` remains its preexisting compatibility alias.

```text
GET /api/locations/resolve?q=Rewari
GET /api/gyms/nearby?lat=...&lng=...&radius=5000
GET /api/gyms/search?query=Rewari[&pageToken=...]
GET /api/gyms/place/:placeId
GET /api/gyms/compare?ids=g:placeId,g:otherId
GET /api/gyms/place/:placeId/photo?name=places/.../photos/...
POST /resources/discovery                 (same-origin web proxy)
GET /resources/maps-config                (public browser settings only)
```

Validation and error shapes are documented in [API](API.md). Browser coordinates travel in the proxy POST body, not browser navigation/request URLs. API server-to-server GET query logging must remain disabled at ingress/APM too. DTOs carry source, retrieval time, nullable data and separate partner facts. No write endpoint, DB migration, bulk import or provider cache. Existing foundation seed remains nonpersonal and idempotent. Four real PostgreSQL/PostGIS regression cases verify extensions/geography, actual API health/status and database protections/failure behavior.

## Verification commands and results

Pinned workspace tools: Node 24.22.3, pnpm 12.18.0, PostgreSQL 17/PostGIS 3.6.2. Before pnpm commands in this existing Windows workspace:

```powershell
$env:PATH = (Join-Path (Get-Location).Path '.tools\node-v24.22.3-win-x64') + ';' + (Join-Path (Get-Location).Path '.tools') + ';' + $env:PATH
```

| Exact command | Final result |
| --- | --- |
| `pnpm lint` | PASS — ESLint workspace checks |
| `pnpm typecheck` | PASS — shared/API/web and browser-tool types; Prisma generation + route types |
| `pnpm test:unit` | PASS — 53 tests in 14 files, including actual Express/Google-adapter contract tests with synthetic HTTP transport |
| `pnpm test:integration` | PASS — 4 actual PostgreSQL/PostGIS tests; unchanged migration deploy twice and idempotent seed twice |
| `pnpm build` | PASS — shared/API and web client/server production bundles; Google map module is a separate lazy chunk |
| `pnpm test:e2e` | PASS — 52 cases, 26 desktop + 26 mobile, 2.6 minutes on final run; includes all 38 M2/M3 cases |
| `pnpm format:check` | PASS — all matched implementation/configuration files |
| `pnpm install --frozen-lockfile --offline` | PASS — lockfile unchanged; all four workspace projects up to date |
| `pnpm db:validate` | PASS — unchanged Prisma schema validates |

Formatting command: `pnpm exec prettier --write apps packages scripts tests "*.json" "*.ts" "*.js" .github/workflows/ci.yml compose.yaml pnpm-workspace.yaml README.md`, followed by targeted writes after fixes. Historical archive/output excluded. Native PostgreSQL was started using `powershell -NoProfile -File scripts/start-native-postgres.ps1`; no service/global settings or existing user databases were modified. Schema changes/resets were not necessary.

Interim findings: source/test typing issues were corrected before passing static checks. OneDrive transient EBUSY dependency reads interrupted one typecheck and one browser-server startup; reruns were required. First executed browser suite: 46/50 passed, with an obsolete M3 production-error assertion and quota fixture backoff contaminating the following test. The assertion was updated for the implemented M4 screen, and the test fixture now emits a short Retry-After which the test explicitly waits out. Runtime backoff was preserved. Additional failure/Origin/invalid-radius cases increased the suite to 52, all passing. Visual review corrected fixture rating labels and source-neutral homepage/footer copy; the final full 52-case rerun passed. An initial isolated dev browser hydration wait expired while Vite optimized dependencies; the rerun completed in 7.5 seconds with no browser errors. Final results supersede interim attempts; live acceptance is still blocked regardless of automated results.

Additional read-only evidence: all nine archived hashes and the legacy HTML preview hash match MANIFEST; 88 current local Markdown links resolve and code fences balance; git ignore protects both private env files/tools/cluster; `git diff --check` passes (limited by the uncommitted baseline); client build scan contains none of `DATABASE_URL|DIRECT_DATABASE_URL|local_only_change_me|password_hash|postgresql://|offline-public-test-key|offline-geocode-key`. Exact supporting commands: `git check-ignore apps/api/.env apps/web/.env .tools/node-v24.22.3-win-x64/node.exe .local/pg17/PG_VERSION`, `git diff --check`, `rg -l 'DATABASE_URL|DIRECT_DATABASE_URL|local_only_change_me|password_hash|postgresql://|offline-public-test-key|offline-geocode-key' apps/web/build/client` (no matches, expected rg exit1), plus read-only PowerShell `Get-FileHash`/Markdown link comparisons. Screenshots were visually inspected: no horizontal clipping in the tested views, and source/test labels remain prominent. No Google premises photograph is bundled.

Launch acceptance mapping: criteria1–8 (configuration, actual locations/search/results/map/details) remain live BLOCKED, though offline flows are tested. Criteria9–15 (known-data filtering, max-three comparison, missing/provenance/attribution/key/cost controls) are implemented and tested offline; actual Google display/billing restrictions still need live review. Criteria16–18 pass local automated/responsive/PostgreSQL regression checks. Criteria19–20 pass source/fixture-label/history checks: synthetic data is never shown as genuine, and no destructive DB change occurred. These local passes do not override the live blockers.

Browser coverage uses desktop 1440 and mobile 360 projects, with responsive checks at 360/390/768/1024/1440. Existing M2/M3 suites remain included. M4 scenarios cover manual area choice/search, click-only location/denial/unavailable/timeout/privacy, shared-input validation/proxy Origin, radius/filters/rating sort, map/list synchronized selection/config error, details/photo author credits/max-three comparison/reload/removal/missing place, Text paging/empty/quota/missing keys, SDK map reuse/auth failure/disposal, overflow and axe WCAG 2 A/AA, 2.1 AA and 2.2 AA scans. Automated accessibility checks are not a full manual screen-reader certification.

Backend tests invoke the actual Google adapter against deterministic in-process HTTP responses, not paid endpoints. Test source is TEST, not GOOGLE. Browser provider photo requests and SDK script are locally fulfilled; no real Google API/SDK response is claimed. Production test servers disable fixtures, diagnostics and all paid switches.

## Google setup, startup and local URLs

Full exact API/field mask/SKU/restriction runbook: [INTEGRATIONS](INTEGRATIONS.md). Required after separate approval:

- **API only**, ignored `apps/api/.env`: `GOOGLE_PLACES_API_KEY`, optional separately restricted `GOOGLE_GEOCODING_API_KEY`, `ENABLE_LIVE_PROVIDER_CALLS=true`. Default deadline4000 ms, request budget30/minute. Restrict APIs/server egress; no server key in VITE config.
- **Web only**, ignored `apps/web/.env`: `DISCOVERY_MODE=google`, `VITE_GOOGLE_MAPS_BROWSER_KEY`, `VITE_GOOGLE_MAPS_MAP_ID`, then `ENABLE_LIVE_MAPS=true` only with approval. Restrict public browser key by exact HTTP referrers and Maps JavaScript API. Test map flag must remain false.
- Approved Google project/billing responsibility, Places API (New), Geocoding API, Maps JavaScript API, JavaScript map ID, account/jurisdiction pricing review, quotas/budget, operator notice/terms review and bounded live-smoke authorization. Do not paste keys into chat/docs.

No approval is needed to inspect the disabled configuration path or run offline tests. Existing private configuration was not edited. New web example selects google; absent DISCOVERY_MODE keeps old local/test demo behavior for compatibility. Production defaults google and cannot enable synthetic rendering.

After the existing database is running and shared/generated dependencies are built:

```powershell
pnpm dev
# Or two terminals:
pnpm --filter @fitconnect/api dev
pnpm --filter @fitconnect/web dev
```

- Development frontend **http://localhost:5173**; API **http://localhost:4000**; local/test real DB status **http://localhost:5173/dev/diagnostics**.
- Disabled live path **http://localhost:5173/gyms?mode=google&q=Rewari**. Separate M3 synthetic path **http://localhost:5173/gyms?mode=demo&q=Bengaluru**.
- Isolated automated fixture frontend **http://127.0.0.1:4177**, API **http://127.0.0.1:4102**, only while Playwright owns those servers. Other regression servers: API4100/4101, web4173–4176. The runner stops them afterward.

The ordinary 5173/4000 ports already had running development services, which were preserved. The final startup smoke instead used temporary **http://127.0.0.1:5180** and API **http://127.0.0.1:4080**, forcibly disabling provider/maps flags and keys. Exact launch commands: `pnpm --filter @fitconnect/api dev` with API_PORT4080/WEB_ORIGIN5180/CORS_ALLOWED_ORIGINS5180; `pnpm --filter @fitconnect/web exec react-router dev --host 127.0.0.1 --port 5180` with API_ORIGIN4080/PUBLIC_SITE_URL5180/DISCOVERY_MODEgoogle. The ignored QA harness `pnpm exec node .local/m4-startup-smoke.mjs` owns/stops only these process trees and captured readiness200, real DB diagnostics200 and provider503/no fallback. All temporary smoke and E2E servers were stopped; existing development services/database were retained.

Screenshots from deterministic UI (not live map evidence): `.local/artifacts/m4-test-map-{desktop,mobile}.png` and `m4-discovery-{desktop,mobile}.png`; disabled-provider development screenshot `m4-missing-configuration.png`; Playwright report `playwright-report/index.html`, failure traces under `test-results`. These are ignored QA artifacts. No screenshot represents an actual Google map or genuine gym search.

## Manual review and unresolved gates

1. Run `pnpm dev`, open the disabled real path, submit an Indian city/PIN and verify typed configuration messaging with no fabricated fallback. Use separate demo URL to review preserved M3 behavior. Check real DB diagnostics.
2. Run `pnpm test:e2e`, inspect the local report/screenshots and TEST labels. No Google billing/key setup is required. Check desktop/mobile list-map/filter drawer/comparison behavior; fixtures are not live discovery.
3. Only after G1–G6 approval/setup, run a bounded manual live smoke: one area resolution/choice, one Nearby response (max20), one detail, optional approved photo, one lazy map load, one explicit Text page/continuation if within budget, source attribution and card/marker selection at mobile/desktop. Verify restricted browser/server keys, actual quota/billing counters and absence of precise-location/secret logs. Use operator-approved test coordinates, never a private home location in screenshots. Record results before changing M4 status.
4. Check real browser permission denial/timeouts on supported devices, real provider ambiguity/empty/missing places, auth/quota and map/CSP behavior with approved controlled configuration. Local doubles do not establish provider compatibility or license compliance.

Known limits: live keys/account/billing/API/map restrictions and real smoke are missing; all twenty launch criteria are therefore **not satisfied**. No actual independent partners or owned gym persistence exists until M5. Unsupported verified-price/amenity/equipment/women-only filters stay unavailable. Search is a capped provider sample, not all gyms; distances are straight-line estimates and radius in Text Search is bias only. Server limits/counters are per-process, SSR clients share API budget; production scaling needs shared controls and reviewed ingress logging. Remote CI/Docker/deployment, live devices/provider limits, final privacy/legal notice and full screen-reader/manual audit are unverified. No accounts, claims, real favorites, trials, payments or consultations are implemented here.

M5 remains deferred: independent owned gym/profile/reference/catalog/membership storage, first-party public SEO records and production partner enrichment. Claims/trials belong to their later approved slices. Stop for user review; no next-milestone work or live activation is implied.
