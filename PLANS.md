# FitConnect MVP execution plan

Baseline: 13 November 2026, Asia/Kolkata; M1–M3 verified. **M4 implementation/offline checks verified on 1 December 2026; overall live acceptance BLOCKED.** No paid Google usage/live smoke/account activation approved and no credentials configured. [M4 report](docs/M4_REPORT.md) records exact evidence and remaining gates. Stop for review; M5 is not approved or started. Live acceptance cannot be claimed until its gates pass.

## Canonical documents and decisions

- [PRD](docs/PRD.md), [user journeys](docs/USER_JOURNEYS.md), [architecture](docs/ARCHITECTURE.md).
- [Database](docs/DATABASE.md), [API](docs/API.md), [design system and wireframes](docs/DESIGN_SYSTEM.md).
- [Security](docs/SECURITY.md), [integrations](docs/INTEGRATIONS.md), [MVP acceptance](docs/MVP_ACCEPTANCE.md).
- [Contributor rules](AGENTS.md), [environment inventory](.env.example), [milestone 1 evidence](docs/M1_REPORT.md).

Confirmed with the user: apps/web + apps/api + packages/shared; India-wide discovery with individually verified pilot partners; accounts/requests for adults 18+; request-then-approve for trials and consultations; no approved Google setup yet. These replace the former frontend/backend names and P0/M1 numbering. Milestones now match the new brief's 1–9 sequence. Earlier planning/config files are preserved with SHA-256 verification in the [historical archive](docs/archive/prior-vision/README.md).

MVP excludes chat/video, online payments/subscriptions, automated nutrition/workout recommendations, food logging, challenges, referrals/community and advanced analytics. Nutrition has future safety requirements only. Trial offers are free in this release; professional rates are informational and no platform payment is collected.

## Iteration contract

Read AGENTS.md and this plan; inspect actual files; identify exact milestone deliverables/dependencies; implement a working slice; add appropriate unit, real-database integration and Playwright tests; run verification; report changed files, exact commands/outcomes, mocks, manual checks and issues; stop for review. A blocked check never counts as a pass. Do not start the next milestone without approval.

From milestone 2, planned root commands are `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build`, `pnpm db:validate`, `pnpm db:migrate:deploy`. Milestone 2 creates them and documents fresh-checkout run order. No no-op/no-tests script may satisfy a check. Domain migrations are added when their working slices ship, not by creating the full database design at once.

## Milestones, deliverables and acceptance

### M1 — planning revision, complete

Deliver: the twelve requested canonical files, approved decisions, navigation/route map, initial desktop/mobile wireframes, logical data and REST/provider contracts, scope boundaries, technical risks/prerequisites and acceptance IDs. Archive existing documents/configs without changing their bytes; preserve the existing preview in place as legacy design exploration. Update instructions and document all deferred functionality.

Acceptance: required files exist and are nonempty; relative links, Markdown fences/tables, cross-document names/statuses/routes and environment keys are consistent; archive hashes and unchanged preview hash pass; every MVP journey traces to milestone/scenario IDs; no app initialization, dependency install, migrations or live API calls. Application lint/typecheck/tests/build are N/A because there is no application. Evidence is recorded in M1_REPORT; stop before M2.

Dependencies: none external. No new credentials/accounts required. Status is set complete only after document checks pass.

### M2 — monorepo, development environment, database, CI and tests

Deliver: initialize Git only if still absent (no automatic commit/push), pnpm workspaces at the approved paths, strict TypeScript/lint/format settings, exact supported runtime/package-manager pins and lockfile; React/Vite/Router SSR build; Express importable app and domain structure; shared Zod contracts; validated/redacted per-app environment configuration; local PostgreSQL 17 with supported PostGIS 3.x and btree_gist; Prisma config, minimal identity foundations and nonpersonal health fixture; development seed; CI workflow source and Windows setup README. No marketing/auth/marketplace features yet.

Working slice: browser → `/api/system/status` → actual database query; liveness independent of DB and bounded readiness checks. Persisted development fixture must not be required to build or boot a production deployment; operational status can report DB reachability without a fixture. Migrations install necessary extensions without dropping/resetting any existing database.

User's M2 addendum: a homepage shell plus /gyms, /gyms/:id, /trainers, /dietitians, /login and /register visibly unfinished placeholders; reusable responsive header/footer/container, inputs/cards/forms/loading/error/empty primitives; typed API client; diagnostics moved from homepage to /dev/diagnostics and disabled with its read resource in staging/production. Add canonical GET /api/health plus GET /api/v1/health compatibility alias, retaining existing operational routes and apps/api/prisma. Add basic per-instance rate limiting with standardized 429/Retry-After, reusable Zod request middleware and an explicit future-module registry without fake business endpoints. Tests must cover desktop/mobile navigation, production diagnostics denial, alias health, rate limiting, typed client errors and reusable UI rendering. These foundation additions do not authorize functional search, authentication or other M3+ features.

Acceptance: fresh frozen-lockfile install and all three workspace builds/types pass; fresh/repeat migrations and repeatable development seed pass; actual DB success/unavailable states are tested; web status works at 360/1440 px, SSR HTML is meaningful and no secrets enter web bundles. Invalid config fails with key names only. Unit validation/redaction tests, Supertest/real DB tests and Playwright success/failure pass; no empty test scripts. CI source validated locally, remote CI unclaimed until an actual run exists. Stop.

Dependencies: approved M2; supported Node/pnpm and Docker or an isolated real PostgreSQL/PostGIS instance; network/tool installation may require native approval. Resolve versions against official releases at implementation time. No paid provider dependency. Estimate 4–6 engineer days, excluding approval/infrastructure waits.

### M3 — landing and responsive search UI

Approved detailed addendum (14 November): premium homepage and responsive native modal navigation/filter drawers; URL-restored manual search/filters/sort, synthetic API adapter and local/test-only demo fixtures; demo gym details, max-three comparison, temporary favorites, sample trainer/dietitian directory/profile previews; informative owner/resource/about/contact/privacy/terms pages. Reuse apps/web/app and existing shared/API infrastructure. No paid APIs, schemas, real booking/verification, or indexed demo pages. Explicit browser location remains in ephemeral memory and never navigation URLs/logs; synthetic fixtures have no real coordinates, so distance is unavailable. Verify at 360/390/768/1024/1440 px, keyboard/modal focus, accurate filters/unknown facts, SSR, transport failures and M2 database regressions. Rights-cleared local photos and an asset register are prerequisites. The attached brief authorizes these preview detail/comparison/directory UIs ahead of M5/M8, without authorizing their real backend domains.

Deliver: exact homepage headline/navigation, tokens/shadcn components, semantic SSR/prerender marketing, manual city/area/PIN form and explicit geolocation action; query/result contract through a **clearly labeled demo** API adapter; filter/list-map design states, safe preliminary result summaries and links gated to implemented behavior; footer/contact/policy pages, beginner resource index and partner onboarding information. No fabricated verified professionals/partner inventory: sections hide or have truthful empty states until M7/M8. Demo map is schematic, not scraped tiles.

Acceptance: input→API→synthetic result flow works; banner labels all demo data and no-index metadata; denial leaves manual search usable; typed query validation, loading/empty/retry/partial states and keyboard focus pass at 360/768/1440 px; no actual geolocation before click and no secret in web config. Layout, SSR, contract and E2E tests plus standard checks pass. Stop.

Dependencies: M2; rights-cleared brand assets/asset register (use abstract design until licensed photos exist). Estimate 4–7 days.

### M4 — real Places and map discovery

Detailed brief approval (1 December): retain /api; implement Google Nearby/Text/Details, India manual geocoding/ambiguity, 2/5/10/15/20 km radii, typed no-store DTOs, safe quota/deadline/retry/cancel controls and lazy compatible maps. Upgrade existing premium discovery/details/comparison, keeping user coordinates/provider payloads transient and source attribution distinct. No actual owned catalog exists until M5: add a provenance-preserving repository boundary and test matching without fabricating partners or unnecessary migrations. Use explicit, visibly labeled deterministic HTTP/map test doubles, never automatic demo fallback. Live keys, separate map activation and paid-smoke approval remain blockers even if automated tests pass.

Deliver: Google Nearby Search, Text Search and Place Details adapter; approved Geocoding for manual centroids; Google Maps display; operation-specific field masks, exact attribution, transient response handling, timeouts, quotas and circuit breaking; distinct owned/provider pagination and incomplete-filter coverage. Offline adapter tests do not make live discovery complete.

Acceptance: fixture-backed contract tests assert URLs/body/masks, timeout/quota handling, no restricted persistence and mandatory attribution; geocoding ambiguity resolved before radius query; map/list selection agrees; unsupported fields stay unknown; approved live smoke tests verify actual search/details/map with configured restricted keys and recorded source/time. Live acceptance is **BLOCKED** until account, billing, keys, quotas and paid API use are explicitly approved. Do not silently swap in demo mode or declare this milestone complete without live evidence. Stop.

Dependencies: M3 + integration gates G1–G6 in INTEGRATIONS. Estimate 5–8 days excluding provider approvals.

### M5 — gym profiles, comparison and owned records

Deliver: transient external detail pages, separately persisted independent partner profile/catalog/hour/membership/photo models and repositories; published first-party SSR profiles; reviewed provider links/deduplication; truthful price/source/verification labels, directions links and comparison of up to three locations. No unapproved public content-entry API; operational independent data uses a guarded local import fixture/command until ownership tools ship. Actual production records require documented rights/source.

Acceptance: only validated provider IDs link records; external payloads absent from database/logs/cache/SSG; unknown price/equipment cannot pass corresponding filters; annual/monthly membership terms compare honestly; fourth selection refused; nonpartner profile offers directions, not trials; owned content appears in raw HTML/canonical/sitemap while external/demo/private pages do not. DB/contract/rendering/E2E and standard checks pass. Stop.

Dependencies: M4 live validation; independent data/asset permission and PostGIS. Estimate 5–8 days.

### M6 — accounts, favorites and role dashboards

Deliver: registration/adult attestation, email verification, login/logout/recovery, opaque cookie sessions/CSRF/rate limiting, active role/resource policy, admin MFA/local bootstrap, `/me`, favorites, transactional notification worker, privacy notice/consent records and actual export/deletion request processing for data held so far. Role navigation exposes only implemented actions; owner/pro onboarding becomes functional at M7/M8.

Acceptance: local test mailbox verification/recovery works; generic recovery response, single-use token, revocation/logout/cache clearing and CSRF/CORS cases pass; no self-assigned privileged roles; saved external favorites retain identifiers only; A cannot read/mutate B; deletion/export completes and artifacts expire. Auth/favorites/privacy E2E and standard checks pass. Stop.

Dependencies: M5; local mail adapter no account purchase; public notices reviewed before live users. Estimate 6–9 days.

### M7 — gym claims, verification and trial management

Deliver: independent ownership evidence workflow, private upload quarantine/scanning; minimal scoped admin review/suspension/audit tools; active branch grants; owner profile/price/catalog/hours/offers editing; free trial offers/slots; request→approve/reject→completion/cancel/no-show/expiry and history/email; eligible first-party gym reviews and complaint moderation. No auto ownership from submitting a claim.

Acceptance: claimant cannot self-approve; unapproved claimant cannot edit; owner A cannot access gym B; admin decisions have reason/version/MFA/audit; 20 pending requests for a capacity-five slot reserve zero places, and 20 concurrent confirmation attempts allocate at most five; duplicate confirm/cancel cannot double allocate/release; failed approval remains pending until resolved/expired. Scanned evidence is private and retention enforced; expired/suspended offers stop new requests. One genuine eligible completed trial permits one moderated review. Standard checks + two-role/admin E2E pass. Stop.

Dependencies: M6; ownership rubric, independent reviewer and production private storage/scanner before real documents. Estimate 8–12 days.

### M8 — professional verification and consultation requests

Deliver: trainer/dietitian application and issuer-checked credentials, expiry/review/admin decisions; public profiles/rates/languages/services, availability/time off/buffers, advisory slots and request approval/history/cancellation; professional dashboard, scoped booking-issue review and eligible professional reviews. Rates are informational; no checkout or chat.

Acceptance: pending/unverified/suspended professional cannot publish verified or accept work; applicants cannot review themselves; pending requests can overlap but concurrent approvals create one conflicting confirmed interval; buffers apply across all services; adjacent valid intervals work; schedule/time-off writes serialize with confirmations; UTC/IANA and DST ambiguity/nonexistence cases pass; requester/professional/admin see only scoped data. Standard checks + credential/consultation E2E pass. Stop.

Dependencies: M7; credential policy/reviewer and transactional constraints. Estimate 7–11 days.

### M9 — security, SEO, QA, accessibility and staging

Deliver: unified existing admin queues, privacy/complaints/audit access, security/accessibility/performance/SEO fixes, full end-to-end matrix, retention workers, backup/restore drill and runbooks; reviewable exact staging artifact/target/configuration/cost proposal and deployment only after specific approval. No advanced analytics or deferred feature implementation.

Acceptance: no unresolved critical/high security issues; critical journeys pass WCAG 2.2 AA automated + manual keyboard/screen-reader review; correct initial HTML/canonicals/structured data/sitemap; no synthetic listings/mock identity/live-key leakage; approved live map and transactional email/storage/scanning checks; load tests and recovery targets in MVP_ACCEPTANCE met. Staging E2E passes after authorized deployment. If account/deployment approvals are missing, report blocked release checks, never production readiness. Separate production approval remains required. Stop.

Dependencies: M2–M8 accepted; approved host/domain/region/processors, support/privacy/incident owners, published notices and live provider budget. Estimate 8–12 days.

Estimates are for one experienced engineer; not commitments. Exclude legal/provider/reviewer/user waits; re-estimate per accepted milestone. Do not bypass a blocked dependency by starting the next milestone without explicit scope/review approval.

## Technical risks and accountable gates

| Risk | Mitigation / gate | Accountable role |
| --- | --- | --- |
| Provider cost, abuse and unavailable Google setup | Small reviewed field masks, server budgets/quotas, restricted keys; M4 live gate remains blocked | Product owner + engineer |
| Restricted Google data leaks into catalog/index/cache | Independent records + ID links; transient external DTOs; persistence/log/SSR tests | Architect + reviewer |
| Manual geocoding ambiguity / sampled provider results | User selection, bounded radius, separate source cursors and incomplete-coverage notices | Engineering + UX |
| Double confirmation or stale schedules | Slot locks/counters; exclusion constraints; idempotent decisions and race tests | Engineering + QA |
| Fraudulent ownership or credentials | Independent method/issuer check, private evidence, scoped grants, expiry and audited suspension | Trust operations |
| Session/evidence/location privacy leak | Least privilege, CSRF, redaction, scan/download authorization and deletion tests | Security/privacy lead |
| Unmaintained/incompatible packages | Verify official stable status/engines and lock exact compatible versions at M2 | Engineering |
| Indian privacy/incident duties and host region | Legal-reviewed operative-date/processor/retention register before release; no blanket compliance claim | Privacy/legal + operations |
| SSR publishes external, private or suspended content | Explicit publishable DTO and noindex/cache purge tests | Engineering + QA |
| Polished but incomplete UI or preview mistaken for product | Acceptance IDs and functioning CTAs; legacy preview clearly historical; no readiness claim without live tests | Product + QA |

## Execution ledger

| Milestone | Authorization / state | Evidence / next gate |
| --- | --- | --- |
| M1 | COMPLETE — approved documentation iteration, checks passed | [M1 report](docs/M1_REPORT.md): 12 canonical files, 93 local links, 46 acceptance cases, 63 env keys, 9 archive hashes + preserved preview; stopped before M2 |
| M2 | COMPLETE — supplied detailed brief verified | [M2 report](docs/M2_REPORT.md): 24 unit, four real PostgreSQL integration and 16 desktop/mobile browser tests; lint/format/types/build, migration/seed, dev startup and frozen install pass. Docker runtime/remote CI unverified. Stop before M3 |
| M3 | COMPLETE — detailed premium homepage/discovery preview verified | [M3 report](docs/M3_REPORT.md): 35 unit, four real PostgreSQL integration and 38 browser cases, five widths, axe/keyboard, lint/format/types/build, frozen install and dev startup pass. Stop before M4 |
| M4 | Implementation/offline checks VERIFIED; overall live acceptance BLOCKED | [M4 report](docs/M4_REPORT.md): 53 unit/HTTP, four actual PostgreSQL and 52 desktop/mobile browser tests; five widths, axe, lint/format/types/build, frozen install and isolated dev startup. Missing credentials, paid-use/map approval and actual provider/SDK smoke remain G1–G6 blockers. Stop before M5 |
| M5–M9 | Planned / not started / not approved | Separate acceptance and approval per milestone |
| Google live integration | Not configured or approved | M4 live acceptance blocked; no paid calls made |
