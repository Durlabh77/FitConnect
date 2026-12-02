# Milestone 3 — premium homepage and synthetic discovery preview

Status: **COMPLETE AND VERIFIED**, 14 November 2026, Asia/Kolkata. The approved detailed M3 brief is implemented; final lint/format/types/build, 35 unit tests, four real PostgreSQL integration tests and all 38 browser cases pass. M4 is not approved or started. No live provider, real gym/professional, booking, account or production-readiness claim.

## Result and boundaries

The existing monorepo, SSR architecture, M2 components and actual database-backed diagnostics are preserved. M3 adds a premium responsive homepage, manual location search/PIN validation, URL-restored sample filters/sort, gym cards/details, at-most-three comparison with refreshable URL and removal, temporary card favorites, non-live map/list, sample trainer/dietitian directories/profiles, beginner resources and owner/about/contact/draft-policy pages. All gyms, ratings, prices, facilities, experience and profiles are explicitly synthetic. No verified badge, real testimonial, inventory or appointment is fabricated.

Homepage sections cover hero, how it works, demo gyms, benefits, sample trainers, future dietitian support, six goal journeys, owner information, resources, final CTA and full footer. Six locally served responsive WebP assets have an [asset/license register](ASSETS.md). Professional portraits are illustrative monograms. Buttons rendered as links retain high-contrast dark text on lime.

The user's expanded brief explicitly authorizes demo detail/comparison/directory UI ahead of the planned real M5/M8 domains. Those later domains remain unimplemented. Existing apps/web/app, apps/api/prisma and /api conventions are retained rather than adopting the brief's illustrative src folder. No database migration or private env overwrite. No deployment, remote push, paid API or third-party message.

## Files created or modified

| Paths | Purpose |
| --- | --- |
| apps/web/app/components/home/{hero,featured-gyms,featured-trainers,story-sections}.tsx | Small homepage sections and truthful dynamic empty states |
| apps/web/app/components/layout/site-layout.tsx; components/ui/{drawer,photo,states}.tsx | Navigation/footer, native modal focus management, responsive images, accessible heading levels |
| apps/web/app/components/search/location-search.tsx | Labeled manual search, validation/clear, explicit geolocation with success/denial handling |
| apps/web/app/components/gyms/{demo-notice,filters,gym-card,map-view,results-skeleton}.tsx | Reusable results/filter/map/skeleton/source presentation |
| apps/web/app/components/professionals/{directory,professional-card}.tsx; data/demo/professionals.ts | Separate sample professionals, search and format/specialty controls |
| apps/web/app/features/gym-comparison/context.tsx | In-memory max-three selection, removal/tray and visible live feedback |
| apps/web/app/routes/{home,gyms,gym-details,compare,trainers,dietitians,professional-details,resources,resource-details,information}.tsx | Complete approved preview and information routes |
| apps/web/app/{root.tsx,routes.ts,marketplace.css}; apps/web/server.mjs | Shared brand/layout, route splitting/registration, first-party geolocation policy |
| apps/web/app/lib/{api-client,discovery.server,professionals.server}.ts; data/resources.ts | Typed safe read client, server environment gates, static general education |
| packages/shared/src/{discovery,discovery.test,index}.ts | Strict contracts, honest filters/money/hours, provider interface, ID limits and Node ESM exports |
| apps/api/src/modules/discovery/{demo-fixtures,demo-provider,routes}.ts | Independently labeled synthetic API adapter, no database/provider calls |
| apps/api/src/{app.ts,modules/registry.ts,platform/config.ts}; tests/unit/discovery.test.ts | Local/test-only route mounting, module state and production fail-closed defaults; Supertest coverage |
| apps/web/tests/discovery-components.test.ts | Navbar/search/card/filter/map/native-semantic rendering |
| tests/e2e/{navigation,discovery,responsive}.spec.ts; scripts/e2e-{api,web}.mjs; playwright.config.ts | Browser journeys, outages, production exclusion, five widths and accessibility; M2 foundation.spec.ts retained |
| package.json; pnpm-lock.yaml | Pinned development-only accessibility test dependencies |
| AGENTS.md; PLANS.md; README.md; .env.example; docs/{PRD,ARCHITECTURE,API,DESIGN_SYSTEM,USER_JOURNEYS,SECURITY,INTEGRATIONS,MVP_ACCEPTANCE,ASSETS,M3_REPORT}.md | Current scope, implementation boundaries, prerequisites and evidence |

New dependencies: **@axe-core/playwright 4.14.0** (automated accessibility) and **playwright-core 1.65.0** (matching explicit peer). Official registry metadata identifies Node >=22.12, compatible with pinned Node 24.22.3; existing Playwright is 1.65.0. No runtime dependency or payment/map SDK was added. Installation uses exact versions and frozen lockfile checks.

## Routes, data and privacy

Working routes: `/`, `/gyms`, `/gyms/:id`, `/gyms/compare`, `/trainers`, `/dietitians`, `/professionals/:id`, `/resources`, `/resources/:slug`, `/for-gym-owners`, `/about`, `/contact`, `/privacy`, `/terms`. `/login` and `/register` remain disabled previews. `/dev/diagnostics` and its resource still require local/test.

New API routes are `/api/demo/gyms`, `/api/demo/gyms/compare`, `/api/demo/gyms/:id`, mounted only in local/test. They use strict Zod inputs, allowlisted output schemas, safe errors, no-store, request IDs and existing rate limits. They never populate the live `/api/gyms/*` routes. Unknown fields/IDs, duplicate IDs and fourth comparison are rejected. Arrays accept a single or repeated HTTP value. Fixtures are finite (five records), bounded to 20 results, without claiming a live total/cursor or actual regional coverage.

Demo location is text matching, not geocoding. Positive filters require known values; missing facts stay unknown. All sample prices are monthly integer minor INR units. No actual coordinates exist, so distance/radius are disabled and distance ordering is explicitly unsupported. Browser location is requested only on click and discarded; it is never sent to API, logged or placed in URL/canonical. Manual query/filter/IDs use URL state. Card favorites and selections are memory-only; comparison IDs restore the table directly after reload. No cookies or localStorage auth/session is introduced.

Public content uses existing React Router/Vite SSR with semantic HTML and route-level titles/descriptions; homepage has social title/description. Keep this architecture for M4 and later public owned-profile SSR. No rewrite needed. All current previews remain noindex/no-store; there is no synthetic sitemap/structured business data, autogenerated city page or false canonical claim. Only independently publishable real profiles may later enter reviewed indexing/caching.

## Verification evidence

Pinned workspace tools are activated per README; no global installation changes:

```powershell
$env:PATH = (Join-Path (Get-Location).Path '.tools\node-v24.22.3-win-x64') + ';' + (Join-Path (Get-Location).Path '.tools') + ';' + $env:PATH
```

| Exact command | Latest result |
| --- | --- |
| powershell -NoProfile -File scripts/start-native-postgres.ps1 | PASS — existing isolated loopback cluster, no reset or installed service change |
| pnpm add -Dw --save-exact @axe-core/playwright@4.14.0 playwright-core@1.65.0 | PASS — two pinned dev dependencies |
| pnpm lint | PASS |
| pnpm typecheck | PASS after final metadata correction |
| pnpm test:unit | PASS — 35 tests, 11 files |
| pnpm db:validate | PASS — unchanged schema |
| pnpm test:integration | PASS — four real PostgreSQL/PostGIS tests, migrations twice and seed twice, no reset |
| pnpm build | PASS — shared, API, SSR server and browser bundles |
| pnpm test:e2e | PASS — final run 38 passed, 19 per desktop/mobile project, including page metadata and actual outage retry response |
| pnpm install --frozen-lockfile --offline | PASS — lockfile current, cached installation verified |
| pnpm format:check | PASS |
| pnpm dev | PASS — bounded real startup smoke: homepage/discovery SSR 200, API health 200, actual DB diagnostics connected; only launched process tree stopped |
| powershell -NoProfile -File scripts/stop-native-postgres.ps1 | PASS — only the marked workspace cluster stopped; data retained |

Read-only verification passes for nine archived SHA-256 hashes and the unchanged historical HTML preview, ignored private env/tool/cluster files, canonical Markdown links/fences and absence of database credential markers in the final browser bundle. Git remains local/uncommitted; no remote or deployment action. Playwright-owned servers and the bounded dev smoke process tree were stopped; the marked database was stopped after QA. Start it again before manual diagnostics.

Formatting uses `pnpm exec prettier --write apps packages scripts tests "*.json" "*.ts" "*.js" .github/workflows/ci.yml compose.yaml pnpm-workspace.yaml README.md`, plus targeted changed-file formatting. Historical files are excluded. New source checks are meaningful; no no-op test scripts or skipped database substitutes.

Coverage: shared typed validation and missing-fact filtering/sorting; Supertest demo success/error/production denial; UI render semantics; real DB migration/extension/uniqueness/FK/readiness regressions. Browser tests cover manual search/PIN, restored URL filters, real async skeletons, demo details/404/metadata, max-three/removal/refresh comparison, temporary favorites, map/list, empty states, no permission on mount/denial/success without coordinate leakage, sample directory filters/profiles, information routes, diagnostics outages/retry/no-JS/CSP, account boundaries and production exclusion. Normal, broken-DB and unreachable-API instances use actual server/network conditions. Only the named browser permission adapters and controlled request barriers are test doubles.

Responsive browser loops exercise home/discovery/detail/comparison at **360, 390, 768, 1024 and 1440 px** with no page overflow. Mobile comparison scrolls inside a labeled keyboard-focusable region with sticky row labels. Native navigation traps Tab and supports Escape/focus return. Axe scans six public preview routes in desktop/mobile with WCAG 2 A/AA, 2.1 AA and 2.2 AA tags. Passing automated/keyboard checks is not a full assistive-technology audit.

Screenshots: ignored `.local/artifacts/m3-home-{360,1440}.png`, `m3-home-full-{desktop,mobile}.png`, and `m3-{discovery,detail,compare}-{360,1440}.png`. Representative home, mobile results and comparison images were visually inspected; no broken images or overlapping layout observed. Screenshots are local review artifacts, not deployment evidence.

Intermediate failures were fixed: single HTTP amenity values, Node ESM relative export extension, required-children test typing, controlled checkbox feedback during async requests, native drawer Tab cycling, anchor-button contrast, step-number contrast and the installed React Router 8 `loaderData` metadata signature. One later outage browser case hit the document load timeout despite a promptly returned 503; its test now waits for DOM readiness and asserts the actual retry response, with sufficient budget for deliberately bounded failures. The unavailable API uses a confirmed unoccupied loopback port (4199) rather than a forbidden browser port. Failed intermediate runs do not count as passes; final results above govern acceptance.

## Run and manually verify

Use Node 24.22.3 and pnpm 12.18.0. Existing workspace: activate portable tools, start the marked DB and run `pnpm dev`. Individually run `pnpm --filter @fitconnect/api dev` and `pnpm --filter @fitconnect/web dev` in separate terminals after shared/client generation. Frontend http://localhost:5173; API http://localhost:4000. README has fresh Docker and existing Windows setup; current private files/DB port 55432 are retained.

1. Search Bengaluru or 560038. Select sample price up to 1500: only Everyday Club matches. Reset; combine Showers and Free weights: only Form Lab matches. Refresh to verify restoration.
2. Use 360/390/768/1024/1440 px; open/close navigation and filters by keyboard. Deny optional location and retain manual search. The map toggle must say non-live, with no paid tiles or pretend pins.
3. Open Movement House for unknown fields. Trials/directions stay unavailable. A missing demo ID returns 404.
4. Select three gyms; adding a fourth must give feedback and keep three selected. Compare, swipe the table on mobile, reload and remove a gym. Favorites are temporary and reset on reload.
5. Filter trainers by Online and Beginner fitness; open Meera's unverified sample. Check dietitian directory and missing rates; no consultations or credential claims.
6. Check resource/owner/about/contact/draft policy links. No company inbox, social account, testimonial or unavailable signup success is invented.
7. Visit /dev/diagnostics for actual PostgreSQL; verify health aliases remain real. Use APP_ENV=production on the built web process: marketing remains, demo profiles/results disappear and diagnostics return 404.

## Limitations and M4 prerequisites

No live gyms, Google results/maps/geocoding, actual distance, owner verification, genuine reviews, persistent favorites, accounts, trials or consultations. Synthetic hours are fixed examples, not current open status. Policy pages are development drafts. No real contact channel is configured. Docker runtime/remote CI/deployment and physical-device Safari remain unverified. Full screen-reader/manual accessibility, production performance/security and live-provider acceptance remain later release gates. Existing PostgreSQL 17.2 is isolated development compatibility evidence, not a production patch-level recommendation.

M4 remaining scope: review/approve Google account/billing/paid usage, restricted server/browser keys, APIs/quotas/field-mask budget and provider terms; implement actual Nearby/Text/Details and approved manual geocoding with ambiguity; compatible attributed Maps; transient provider DTOs and independent owned records/deduplication; bounded requests/timeouts/retry/quota controls, real-coordinate privacy and filter coverage; offline adapter tests plus specifically approved live smoke checks. M4 has not started and must not be called complete without those live prerequisites.
