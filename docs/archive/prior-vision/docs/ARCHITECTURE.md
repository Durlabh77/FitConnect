# FitConnect technical architecture

Proposed baseline · 13 November 2026. Read with [PRD](../frontend/docs/PRD.md), [Database](../backend/docs/DATABASE.md), [API](../backend/docs/API.md), [Security](../backend/docs/SECURITY.md) and [milestone plan](../PLANS.md). Designs below are future contracts; P0 contains no application.

## System shape and boundaries

Use a TypeScript modular monolith with separate web and API deployments and a worker process from the API codebase. PostgreSQL is the source of truth. This keeps authorization and transactional invariants together while allowing independent frontend delivery. Microservices, an event broker and a separate search cluster are not initial dependencies.

```mermaid
flowchart LR
  B[Browser] --> W[Vercel: React / Vite SSR web]
  B --> A[Persistent Node / Express API + Socket.IO]
  W -->|Public read API only| A
  A --> P[(PostgreSQL + PostGIS)]
  J[API worker: outbox / scheduled jobs] --> P
  A --> O[Private object storage]
  J --> E[Mail / payment / notification adapters]
  A --> X[Places / map / nutrition adapters]
  E --> H[Validated payment webhook inbox]
  H --> A
```

The public SSR web process reads allowlisted API DTOs, not the database. It holds no database, payment, email or encryption secrets. Private dashboards query the API from the authenticated browser; SSR does not need to forward API cookies. Express owns all identity, authorization, pricing, schedules, plans and transactions. Workers call domain services with explicit system capabilities and may not bypass their policy checks.

Proposed production origins: `https://fitconnect.<approved-domain>` for web and `https://api.fitconnect.<approved-domain>` for API/socket traffic. They must be same-site under the approved domain while remaining separate origins. Browser uses credentials plus exact CORS allowlists. The API owns a host-only session cookie. Do not enable insecure cross-site cookies merely to accommodate unrelated preview domains; use matched staging subdomains or a reviewed same-origin development proxy. Public SSR is anonymous by default and must never cache private state.

Vercel serves frontend static assets and the React Router SSR function. Deploy Express + Socket.IO to a managed persistent Node service with WebSocket support, predictable idle behavior and a separate worker. Select managed PostgreSQL with PostGIS + btree_gist, private networking, TLS, backups and suitable region in M9. Render/Fly/Railway or another compatible host are candidates, not approved purchases or provisioning. India proximity and applicable localization/processor requirements need evidence before selecting a host. Do not assume the frontend host will run the persistent API/worker unchanged.

## Planned repository layout

```text
frontend/
  docs/PRD.md               # existing product requirements and UI design
  .env.example              # existing public/web SSR configuration inventory
  app/                      # planned React Router routes, layouts, SSR entries
  src/components/           # planned shadcn-derived UI, tokens, feature components
  src/features/             # planned discovery, booking, accounts, dashboards, chat, plans
  src/lib/                  # planned API client, QueryClient, public config, a11y helpers
  public/                   # planned licensed static assets, robots
  tests/                    # planned web unit tests
backend/
  docs/                     # existing API, database and security plans
  .env.example              # existing server-only configuration inventory
  src/app.ts                # planned importable Express app for Supertest
  src/server.ts             # planned HTTP/socket lifecycle, graceful shutdown
  src/worker.ts             # planned job leasing and shutdown
  src/modules/              # planned domain routers, services, repositories, policies
  src/platform/             # planned config, DB, logger, errors, middleware, adapters
  prisma/                   # planned schema, SQL migrations, dev/test seed
  tests/                    # planned DB, concurrency, adapter and socket integration
packages/
  shared/src/               # public Zod DTOs, enums, events, errors, OpenAPI inputs
tests/e2e/                  # Playwright critical journeys and access-denial cases
docs/                       # shared architecture; future evidence, operations and ADRs
.github/workflows/          # reviewable CI source, added in M1
```

The user-requested `frontend/` and `backend/` replace the earlier apps/web and apps/api proposal. Only planning documents and environment examples exist inside these folders today; source directories, manifests and dependencies await M1. Root AGENTS.md and PLANS.md govern both workspaces. Each process will resolve its own folder's `.env` explicitly (`frontend/.env` or `backend/.env`), with host-injected variables taking precedence. The web must never load backend/.env. Private storage paths are resolved relative to backend/, not the shell's working directory. Shared contracts remain under the planned `packages/shared` workspace.

Domain modules: identity/access, organizations/claims, gyms/catalog/search, professional-verification, scheduling/bookings, reviews/moderation, messaging, notifications, nutrition/plans, payments/subscriptions/ledger, privacy requests, reporting/audit. Each exposes schema → route → policy/service → repository. Avoid one global controller, cross-domain writes hidden inside repositories and importing Prisma models into browser contracts.

Shared contracts are narrow, versioned DTOs; public professionals, private credentials and plan-sharing views have different serializers. Query keys include authenticated identity/context; clear TanStack Query caches and disconnect sockets on logout/context changes. Router loaders populate public-query initial data; do not run a second divergent business-data implementation in loaders.

## Runtime and stable dependency policy

M1 will query official release/registry metadata, verify engines/peer dependencies, install exact versions and include a lockfile in the reviewable source changes. This does not authorize a Git commit or push. This planning pass intentionally installs nothing and does not pretend to have tested a version matrix.

| Component | Proposed selection policy | M1 proof |
| --- | --- | --- |
| Node.js | Latest patched supported Node 24 LTS baseline; consider 26 only after full matrix check | Same runtime in local pins, CI and hosting; native deps pass on Windows/Linux |
| Package manager | Maintained pnpm stable, exact `packageManager` pin | Frozen-lockfile install and workspace scripts |
| React + Vite + React Router | Compatible stable releases; Router framework mode with Vite SSR | SSR/client builds, hydration and route tests; supported Vercel adapter |
| TypeScript | Maintained stable version accepted by toolchain/ORM | Strict typecheck across all workspaces |
| Tailwind + shadcn/ui | Stable compatible Tailwind tooling; shadcn source checked into web | Accessible component smoke test; CSS production build |
| Express | Latest supported patched 5.x | Middleware, errors and Supertest integration |
| Prisma | Supported stable line, provisionally 7.x; no release candidate | Matched CLI/client/PG adapter versions, migration and transaction tests |
| PostgreSQL | Patched 17.x default, supported PostGIS 3.x + btree_gist | Actual image/extension versions recorded; real SQL tests |
| Zod / TanStack Query | Compatible maintained stable releases | Shared schema/API decoding; query invalidation tests |
| Socket.IO | Matching maintained server/client stable line, added M6 | Live connection, revocation, retry and history tests |
| Tests | Compatible stable Vitest, Supertest, Playwright | Root checks execute real test cases; browser binaries pinned by lockfile |

The [Node release policy](https://nodejs.org/en/about/previous-releases) permits production LTS lines. [Express support](https://expressjs.com/en/support/) lists ongoing 5.x support. At research time, [Prisma's release-status page](https://www.prisma.io/docs/orm/release-status) still describes ORM 8 as a release candidate despite an earlier expected GA date; do not infer stability from a calendar date or `latest`. Recheck at M1; use the supported stable line and its version-specific documentation. Do not adopt ORM 6 just because an old example uses it. Record any stable-major decision before schema work.

Updates use reviewed dependency PRs and security advisories; major upgrades need compatibility evidence, not automatic lockfile churn. Install optional provider SDKs only with their milestone. PostgreSQL/PostGIS version support is independent of Prisma's typed feature coverage; use reviewed parameterized SQL where required.

## ADR-001 — SSR for public discovery

Decision: React Router framework mode on Vite, with SSR for published first-party profiles and prerendering for stable marketing content. This satisfies React + Vite while making public text crawlable. It adds a frontend server function and careful public-cache boundaries; a client-only SPA would fail the product's initial-HTML requirement.

The [Router rendering guide](https://reactrouter.com/start/framework/rendering) supports mixed rendering, and [Vercel's integration](https://vercel.com/docs/frameworks/frontend/react-router) documents hosting support. Resolve the current stable adapter combination in M1. Do not depend on experimental React server features to meet this requirement.

- `/`: prerender/SSR useful copy and search form. Search interactions hydrate progressively.
- `/gyms/:slug`, `/professionals/:slug`: SSR allowlisted approved first-party data. First-party public cache target ≤5 minutes with invalidation on suspension/update; readiness/publishing status must be rechecked for critical removals. Failed cache invalidation prevents publication of a sensitive removal until resolved; emergency denylist can block suspended URLs immediately.
- `/gyms`, `/professionals`: usable filtered list; arbitrary parameter combinations and exact location searches are noindex. Do not put precise location in canonical URLs or third-party telemetry.
- `/compare`: noindex query selections; no private content in URL.
- `/app/*`, `/owner/*`, `/professional/*`, `/admin/*`, `/auth/*`: noindex, no-store where personal; client-authenticated API calls. Crawler directives are not authorization.
- External-only place details are live attributed views, no-store/noindex, excluded from sitemap and SSG. No bulk prerendering of provider responses.

Sitemap generation selects only published independently supplied profiles. Canonicals use configured approved origin; temporary/synthetic hosts never self-canonicalize as production. Render JSON-LD via safe JSON escaping and accurate fields, never untrusted HTML. Suspended/removed resources use truthful 404/410 or explicit unlisted response according to policy, not a misleading 200 landing page.

## ADR-002 — identity and authorization

Email/password with Argon2id, opaque 256-bit session tokens and PostgreSQL session records; store keyed token digests, not bearer tokens. HttpOnly, Secure, SameSite=Lax API-host cookie with `__Host-` prefix in production, no Domain attribute, Path=/; local development uses a separate unprefixed name. Idle and absolute expiration, rotation after login/privilege elevation, revocation on reset/suspension and session device listing are explicit.

Implement synchronizer CSRF tokens bound to anonymous preauth sessions and authenticated sessions, plus exact Origin validation for state-changing browser operations. Preauth sessions have short TTL and strict limits. WebSocket handshakes validate origin/session; per-event policy checks include session validity and grant changes. CORS never uses wildcard with credentials. API and worker services share policy code; frontend route guards only improve UX.

Authorization is RBAC plus resource grants and state: user owns record; gym manager has active location grant; professional owns service and has verified status where needed; dietitian has current credential + specific sharing grant; admin has permission and recent MFA. Profile publication and finance rights are distinct. No role alone allows arbitrary private conversation access.

## ADR-003 — geographic data and provider separation

Maintain an independent partner catalog with provenance for submitted fields. External provider references contain permitted provider identifiers only; they are not shadow copies of restricted place payloads. Model display DTOs with source-tagged fields and unknowns rather than merging everything into a falsely verified record. [Google Places policies](https://developers.google.com/maps/documentation/places/web-service/policies) are the candidate adapter's controlling reference; the adapter needs a reviewed field/display/storage matrix before live activation.

Proposed Google Places (New) + Google Maps pairing is conditional on current terms, approved credentials and budget. Persist place IDs when permitted; other provider content defaults to transient request memory. Do not store external names/addresses/reviews/photos in the partner database, analytics, error traces, SSR output caches or background bulk indexes. Return external responses `no-store` and disable durable client-query persistence. Show the required attribution and original-source links in list/map/detail/comparison views. No mixed-provider map display that violates the selected contract. Independently collected owned data can use the approved map under its display policy.

Owned geographic search uses authoritative owner/admin-supplied coordinates and PostGIS `geography(Point,4326)` with GiST index; [ST_DWithin](https://www.postgis.net/docs/ST_DWithin.html) supports meter-based radius checks. Parameterized queries filter publication/permissions first, use bounded radii, then stable distance/ID ordering. Fallback where PostGIS is unavailable requires an explicit ADR and equivalent accuracy/load tests; do not silently drop radius filtering. PostGIS and btree_gist availability are hosting gates.

Provider adapters define timeouts, bounded retries, field masks, typed failures and circuit breaking. Distinguish external result pagination from first-party cursors; duplicates are linked by approved provider references, not guessed ownership. A partial provider failure returns owned results plus a coverage warning, never fabricated results. Location resolution uses a licensed geocoder or independently licensed city/PIN catalog; no public Nominatim/OSM tile service is assumed to be free production infrastructure. Initial mocks are synthetic and labeled.

## ADR-004 — scheduling and inventory

All appointments/trials use a shared booking aggregate with immutable service/price/policy snapshots and append-only state history. Local schedules contain IANA zone + weekdays/wall times; materialized slots are absolute UTC intervals. Store buffers in blocked intervals. Recurrence expansion rejects invalid local times or requires explicit disambiguation. Validate timezone/offset agreement for user selections.

Professionals: use a PostgreSQL exclusion constraint on professional ID + half-open blocked time range for blocking states, including completed appointments to preserve history. Lock the professional schedule row when writing bookings, time off or schedule changes; validate availability inside the transaction. Do not check only the selected service. [PostgreSQL range constraints](https://www.postgresql.org/docs/current/rangetypes.html) provide the database primitive; reviewed raw migration SQL bridges Prisma gaps.

Trials: lock a slot row, verify current offer/rules/publication and capacity, allocate transactionally and append history/outbox. Active requested/held/confirmed allocations consume capacity. Updates cannot shrink below allocated inventory. Idempotency is keyed per authenticated actor/operation; reschedule allocates and releases within one transaction. Lock resource rows in stable order and retry bounded deadlock/serialization failures.

Free offerings confirm immediately when eligible; paid offerings remain disabled until M8. Paid flow is a saga: create expiring hold → create provider order idempotently → signed capture confirmation → confirm booking if valid. Stale holds stay blocking until an atomic expiry transition; never put `now()` into a partial-index predicate. A late capture after expiry triggers refund/manual exception and cannot overwrite another booking. Cancellation/refund are related but separate state machines.

## ADR-005 — durable messaging and asynchronous work

Start with PostgreSQL job/outbox/inbox tables and worker leasing (`FOR UPDATE SKIP LOCKED`, retry count, run-after, dead-letter state). Domain transaction writes records plus events atomically. Workers deliver at least once; downstream handlers and notifications are idempotent. Do not make a booking depend on an email request succeeding. Jobs carry identifiers and minimal metadata, not unencrypted chat/health payloads.

Store messages before acknowledgement and deliver using database-backed history. [Socket.IO's delivery documentation](https://socket.io/docs/v4/delivery-guarantees/) makes application-level persistence/retry necessary. Unique client message IDs, monotonic per-conversation sequence and authorization on replay make retries safe. Encrypt message bodies; receipt cursors advance monotonically. Server emission also checks recipient access rather than trusting stale room membership. Revocation disconnects sockets where possible and always prevents the next event even if disconnect delivery fails. Reconnect uses authenticated REST history to repair gaps.

Single API instance is acceptable locally and for an approved low-scale pilot. Before multiple replicas, add supported shared Socket.IO adapter, distributed rate limiter and tested session revocation fanout. Redis is a candidate, not a mandatory M1 purchase. Worker job leases and retries already tolerate multiple workers. Graceful shutdown stops new work, lets bounded in-flight transactions finish and releases leases.

## ADR-006 — media, nutrition and payments

Use a private S3-compatible storage adapter for evidence and approved sensitive artifacts, with short-lived signed downloads after authorization. Owner marketing media gets a separate sanitized public derivative/bucket. Quarantine, sniffed MIME, size/type limits, malware scan, EXIF removal, randomized object keys and finalization state precede visibility. Local storage and mock scanner are development-only; chat attachments are excluded. See SECURITY for the download/retention policy.

Nutrition uses versioned food data + reviewed ingredient mappings, not model-invented numbers. [ICMR-NIN's IFCT publication](https://www.nin.res.in/ebooks/IFCT2017.pdf) is a candidate India-specific reference; commercial reuse rights must be established independently. [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide/) is an alternative source for appropriately mapped ingredients. Neither establishes nutritional truth for an arbitrary named cooked dish. Keep amount/yield/uncertainty and missing-data semantics; a nutrition mock cannot supply invented consumer-facing values. No external LLM is necessary for initial plans.

Razorpay is a candidate for approved sandbox hosted checkout; the settlement/marketplace model remains a business/provider gate. Follow [its webhook guidance](https://razorpay.com/docs/webhooks/validate-test/) for signature validation and duplicate/out-of-order handling. Separate immutable money events/ledger from provider status; reconciliation recovers missing notifications. Provider adapters never accept a browser's amount or mark success solely from a callback. Live activation and payouts require separate approval.

## Migration, CI and operations policy

Use additive expand/backfill/contract changes; review lock impact and backfill limits. Commit SQL migrations, including extensions, checks, partial indexes and exclusion constraints. Test from an empty DB and the previous fixture snapshot, inspect schema drift and preserve custom SQL during Prisma generation. Use deploy migrations in CI/staging/production, never automatic resets or `db push`. Destructive changes require an explicit backup/recovery plan and approval. Backup restoration is the recovery path for destructive failures; schema rollback is not assumed reversible.

CI sequence: pinned runtime/package manager → frozen install → generate shared/Prisma artifacts → isolated test DB + migrations → lint/typecheck → unit/integration → build web/API → launch test services → Playwright → retain sanitized reports. Apply service health polling rather than fixed sleeps. Development database and test database must be different; fail before cleanup if target isolation is uncertain. GitHub workflow source can be created locally without provisioning a repository or claiming remote CI passed.

Observability records route templates, request/trace IDs, coarse result/error codes, duration, queue lag, provider latency, booking conflicts, signature failures and reconciliation discrepancies. Redact bodies, query coordinates, emails, credentials, cookies and signed URLs. Public errors omit stack/provider internals. Aggregate analytics uses explicit event definitions and consent where appropriate; no session replay on chat/plans/forms.

M9 supplies dashboards/alerts, retained security logs in approved jurisdictions, backups and restore evidence, runbooks, provider-spend alarms and incident ownership. Proposed RPO ≤24 h/RTO ≤4 h require a restore drill. A production deployment must identify exact commit/artifact, migrations, feature flags, host/region, cost ceiling and rollback method for approval. No cloud resources or environment changes are authorized by P0.
