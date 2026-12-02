# FitConnect MVP architecture

## M4 implemented discovery boundary

Existing React/Vite SSR shell → same-origin POST discovery resource → Express `/api` gym-discovery domain → Google Places/Geocoding transport. The web does not issue Places web-service calls or receive server credentials. A lazy Google Maps JavaScript module renders only GOOGLE-sourced places; isolated tests use a visibly labeled first-party adapter. The backend domain separates strict route schemas, service/coalescing/enrichment, read-only owned repository boundary and provider/HTTP adapter. No new package, migration or M5 workflow is introduced.

Google API/Maps calls each require independent explicit flags and approved configuration. Errors do not fallback to synthetic results. M3 demo routes remain local/test-only. Places data stays no-store in active request/browser memory with a five-minute UI expiry. Existing TanStack Query remains for system data; provider content is deliberately outside any durable/dehydrated cache. Shared Zod DTOs contain no ORM models/secrets. The SSR shell is crawlable; transient external details/compare stay noindex and client-fetched, with independent first-party SEO pages deferred to M5. This prevents restricted content entering generated HTML/SSG/search indexes.

Partner enrichment uses exact validated place identities and preserves source facts separately. Default repository is empty until the owned catalog ships; contract tests exercise matching/deduplication/unverified rejection. Real PostgreSQL foundation tests remain required, but provider geography is never inserted into PostGIS. Live behavior is unverified pending [activation gates](INTEGRATIONS.md); see [M4 report](M4_REPORT.md).

Canonical design; M2 implements the foundation described below. Later domains remain planned. See [PRD](PRD.md), [database](DATABASE.md), [API](API.md), [integrations](INTEGRATIONS.md), [security](SECURITY.md) and [M2 evidence](M2_REPORT.md).

## ADR-01 — modular TypeScript monorepo

Use a modular monolith with a separate React web deployment, persistent Node/Express API and API-codebase worker. PostgreSQL is authoritative for identity, owned content, requests and decisions. Avoid microservices, separate search infrastructure and chat/payment SDKs in the MVP.

```text
apps/web/                  React + Vite + Router SSR; UI/features/query client
apps/api/                  Express app/server, domain modules, worker, Prisma/tests
packages/shared/           Public Zod DTOs, errors, typed client contracts
docs/                      Canonical specifications and verification evidence
tests/e2e/                 Playwright journeys across actual web/API/test DB
.github/workflows/         CI source added in M2
```

M2 creates these workspaces/manifests and the system-status slice. The former frontend/backend documents/configs remain preserved in the archive. The supplied detailed M2 brief adds a branded home shell, responsive layout/UI primitives, honest directory/detail/account placeholders and a typed API client. Functional domain routes remain planned. Prisma stays within apps/api/prisma according to the approved architecture; the brief's illustrative root prisma folder is not duplicated.

The `modules/registry.ts` interface records future authentication, gyms, discovery, ownership, trainers, dietitians, bookings, users and administration responsibilities; only the system router is implemented/mounted. Reusable Zod request middleware stores parsed inputs in response locals. Central error handling, safe logging and basic per-process rate limiting precede domain execution. A shared limiter store is a later release prerequisite for multiple API instances.

M3 extends the M2 homepage shell and routes into a premium synthetic discovery preview. `/gyms`, `/gyms/:id`, `/gyms/compare`, `/trainers`, `/dietitians` and `/professionals/:id` render explicitly fictional, unverified examples only in local/test. Login/register remain disabled M2 previews. `/dev/diagnostics` and its read resource remain local/test-only. Web SSR reads API_ORIGIN from its own environment; no private config is serialized. Built servers default to production when APP_ENV is absent. `/api` remains canonical for future domains.

M3 uses the existing React Router framework SSR architecture without a rewrite. Route loaders call a typed API client; a separate `modules/discovery` demo provider uses synthetic fixture records and shared Zod contracts, never the database or Google. `/api/demo/gyms`, its detail and compare endpoints are mounted only in local/test. There is no silent fallback from real APIs to demo. `DiscoveryProvider<T>` leaves response types independent for the future live adapter. The map interface currently renders no tiles, real coordinates or pins. No migrations are added.

URL parameters restore manual query, filters/sort, map/list view and comparison IDs. Browser location is explicitly requested and discarded; exact coordinates never become navigation/API values or logs. Filter controls update optimistically while actual route requests load skeletons. Unknown facts cannot match positive filters; distance controls are disabled because coordinates are unavailable. Selection/favorites live in memory; comparison URLs restore the table after refresh. Native modal drawers provide an inert background, Tab cycling, Escape and focus return. API production config defaults fail closed if APP_ENV is omitted from a production process.

API modules: identity/access; locations/discovery; partner gym catalog; claims/ownership; trials; professionals/credentials; consultations; reviews/reports; notifications/outbox; privacy; audit. Module structure: route + schema + policy → domain service → repository. Services enforce authorization and state; repositories cannot silently bypass ownership filters. Worker capabilities are explicit and limited.

`app.ts` exports the testable Express app; server entry owns listeners/shutdown; worker owns leasing/retry. Shared package exposes allowlisted DTOs, never Prisma entities, private credentials, config or secrets. TanStack Query keys include identity/context; logout clears authenticated caches and SSR never serializes another user's private data.

```mermaid
flowchart LR
  B[Browser] --> W[React / Vite SSR web]
  B --> A[Express API]
  W -->|Anonymous public DTOs| A
  A --> D[(PostgreSQL + PostGIS)]
  A --> G[Approved Google adapter]
  A --> S[Private uploads / public derivatives]
  J[API worker] --> D
  J --> E[Transactional email]
```

## ADR-02 — public SSR and SEO boundaries

React Router framework mode integrates Vite with SSR/prerendering while keeping Express authoritative for data. The [rendering guide](https://reactrouter.com/start/framework/rendering) and [Vercel adapter documentation](https://vercel.com/docs/frameworks/frontend/react-router) inform implementation. Verify the supported stable version/adapter combination in M2.

- Prerender or SSR homepage, policies, owner information and reviewed static resources. Initial HTML includes useful copy/manual search form.
- SSR only approved independently supplied `/gyms/:slug` and verified/published `/professionals/:slug` through public API DTOs. Meaningful text, title/description, canonical and accurate structured data exist without JS.
- External `/places/:placeId`, arbitrary search parameter combinations, comparison, auth, role dashboards and demo content are noindex. External data is transient/no-store and excluded from SSG/sitemaps. No autogenerated city/PIN SEO pages.
- Public partner caching is bounded to five minutes with publication invalidation; suspension/removal uses immediate denial on public reads and purge. If cache removal cannot be verified, block that URL at the edge before treating suspension as complete.
- Private pages/API responses use private/no-store and real backend authorization. Robots directives are not access control. Slug changes use reviewed redirects without redirecting removed/private data to misleading 200 pages.

Public SSR process reads anonymous allowlisted DTOs only and needs no database/email/auth secrets or user cookie forwarding. Dashboard data is client-authenticated. Router loaders and TanStack Query share one API client/schema; avoid duplicate business logic or needless double fetches.

## ADR-03 — provider separation and geographic search

`PlacesProvider` interface supplies resolveLocation, nearbySearch, textSearch and placeDetails plus attribution/capability/error metadata. Google service calls live in apps/api; Maps browser rendering uses the separately restricted public key. Demo adapter is independently selected and conspicuously labeled. No automatic fallback from a failed live provider to synthetic data.

Only permitted provider identifiers persist in external reference tables. External response payloads remain in transient request memory and short-lived visible browser state, not durable query caches/service workers/storage, database rows, logs or search indexes. Owned fields require independent submission/license with field-level provenance; link by reviewed provider ID, never source-copy to populate a profile. See [operation masks and prerequisites](INTEGRATIONS.md).

Manual city/area/PIN resolution uses approved Google Geocoding, filtered to India and explicit candidate selection; no unlicensed postal dataset assumption. Geolocation is browser-side on user action. Coordinates are in-memory request inputs. The prescribed GET routes mean API/gateway/APM logs must redact query coordinates before collection; exact coordinates never become browser navigation URLs or canonical metadata.

PostGIS `geography(Point,4326)` + GiST and parameterized `ST_DWithin` queries apply only to independently maintained owned coordinates. Meter-based radius handling follows [PostGIS documentation](https://www.postgis.net/docs/ST_DWithin.html). If hosting cannot supply required extensions, select a capable host rather than silently removing distance/constraint semantics. Provider results use provider distance/order/display rules; do not insert their coordinates into the owned geographic index.

Public search returns separate partner/provider collections, source-specific cursors/capabilities and coverage warnings. Deduplication suppresses the external duplicate only when reviewed ID linkage proves the same location, preserving source-specific display sections. No invented global result count or full-coverage filter claim.

## ADR-04 — request confirmation kernel

Trial requests and consultation bookings remain separate tables/state machines with shared transition/idempotency/history helpers, not a large nullable payment/chat booking aggregate. PENDING reserves nothing. Expire pending at proposed start; every decision rechecks time even if the expiry worker is delayed.

Trial confirmation: lock slot → check active owner grant/profile/offer/deadline → guard request PENDING/version → verify capacity → increment committed allocation → set CONFIRMED + immutable accepted policy/history + outbox/audit → commit. Full slot returns conflict, leaves request pending and emits no confirmation. Cancellation of a confirmed future request decrements exactly once; pending cancellation decrements nothing. Capacity cannot shrink below historical active allocations.

Professional confirmation: lock professional schedule → verify current credential/profile/service/terms/time off/lead time → confirm request interval including buffers → PostgreSQL exclusion constraint rejects overlaps with blocking states. Pending requests are excluded from that constraint; confirmed/completed/no-show history remains blocking for its historical interval. Time-off/schedule writes use the same lock; never silently move existing commitments. The [PostgreSQL range constraint primitive](https://www.postgresql.org/docs/current/rangetypes.html) is implemented in reviewed migration SQL.

Requests use immutable price/duration/rule snapshots. Client cannot set requester, status, confirmed rate, provider identity or end time. Idempotency keys are actor/operation scoped; stale versions and mismatched replay payloads conflict. DB transactions, not availability caches/UI state, enforce correctness. No holds, online payment saga or automatic booking in this MVP.

## ADR-05 — sessions, jobs and storage

Opaque cryptographically random API-host session cookie; keyed token digest in PostgreSQL, idle/absolute expiry, rotation/revocation and admin MFA. Synchronizer CSRF tokens protect preauth/auth mutations plus exact Origin checks; CORS allows explicit same-site frontend origins. Production web/API use same-site subdomains under an approved domain. Do not weaken cookie security for unrelated preview hosts; use a reviewed same-origin proxy or matched staging subdomains. Public SSR is anonymous.

Domain transactions write outbox events containing identifiers/minimal safe metadata. Worker leases using `FOR UPDATE SKIP LOCKED`, runs bounded retries/backoff and records dead letters. Email is sent after commit and delivered at least once; stable dedupe keys prevent duplicate notices. Notification failures do not reverse committed booking/claim decisions. Worker jobs recheck current eligibility, consent and state.

Use storage adapter for local private development files and approved production S3-compatible storage. Private evidence originals are quarantined/scanned; public gym images are separate sanitized derivatives with rights records. Signed download authorization rechecks parent scope; object keys never appear in public DTOs. Local files/mock scanner/test mail are blocked as production substitutes. No chat attachments.

## Dependency and environment policy

### M2 resolved stable toolchain

Official release/registry metadata was inspected before installation. Exact versions are pinned in manifests and the frozen lockfile; all workspaces are compiled/tested together. Node 24.22.3 is used via an isolated portable runtime in this Windows workspace; the global Node installation is unchanged.

| Component | Resolved version |
| --- | --- |
| Node / pnpm | 24.22.3 / 12.18.0 |
| TypeScript / ESLint / typescript-eslint | 6.0.3 / 10.14.0 / 8.72.2 |
| React / React DOM | 19.3.1 |
| React Router dev/node/express | 8.5.1 |
| Vite / Tailwind | 8.3.8 / 4.3.5 |
| TanStack Query / Zod | 5.107.1 / 4.6.7 |
| Express / Helmet / Pino | 5.3.0 / 8.3.0 / 10.4.0 |
| Prisma CLI/client/PG adapter | 7.10.1 |
| pg | 8.23.1 |
| Vitest / Supertest / Playwright | 5.1.0 / 7.3.2 / 1.65.0 |

TypeScript 7 is currently outside the parser's supported peer range, so 6.0.3 is selected. Prisma 8 remains an RC in the inspected official release status; 7.10.1 is the supported stable choice. pnpm 12 uses workspace YAML settings and an explicit allowBuilds map; deprecated .npmrc/onlyBuiltDependencies configuration is not used. No future product-provider SDKs are installed.

The web production host uses a small Express/React Router adapter rather than the default CLI request logger, to prevent full URL/query logging. It supplies per-request CSP nonces to Router/React streaming scripts, safe error codes, security headers and no-store status responses. Only allowlisted route metadata reaches access logs. The development Vite server is not the production security boundary.

M2 environment files are apps/api/.env and apps/web/.env, created only if missing by setup:local; root inventory is never loaded at runtime. API uses a read-only development database role; direct migration/seed credentials are separate. Dormant auth/provider settings remain out of the foundation process. No database-dependent operation runs during web build.

Proposed runtime baseline: supported patched Node 24 LTS, pnpm stable; PostgreSQL 17 with a supported PostGIS 3.x image and btree_gist. M2 resolves compatible stable React/Vite/Router, Tailwind/shadcn, Express 5, Prisma stable/PG adapter, TypeScript, Zod, TanStack Query, Vitest/Supertest/Playwright. Record exact versions/engines in this document after actual install/build evidence, not during docs-only planning. Check [Node support](https://nodejs.org/en/about/previous-releases), [Express support](https://expressjs.com/en/support/) and [Prisma release status](https://www.prisma.io/docs/orm/release-status); avoid prereleases and unsupported examples.

Root [.env.example](../.env.example) is the grouped inventory; do not load it wholesale in web. M2 creates explicit per-app allowlists and examples; environment file paths resolve from each app root regardless of shell working directory. Host variables override files. Validate only active providers; production rejects demo/synthetic data, test mail/local storage/mock scanner and default auth/DB secrets when those capabilities are enabled. Disabled integrations have no SDK/key requirement. Never prefix a server credential with VITE_.

## Migration, hosting and operational gates

Prisma migration history includes reviewed SQL for extensions, checks, FKs, partial indexes, geography/range constraints and grants. Runtime/migration roles differ. Apply additive expand/backfill/contract changes, test empty/previous snapshots and drift in isolated DBs. No `db push`, schema resets, automatic destructive rollback or migration-history rewrites. Destructive actions require specific approval, backup and recovery plan.

CI from M2: pinned toolchain → frozen install → generate contracts/Prisma → isolated DB/migrations → lint/types → unit/integration → production builds → service health polling → Playwright → sanitized evidence. No remote repository/account changes or claims of remote CI success without an actual run.

Deployment shape: SSR frontend on approved Vercel-compatible hosting; persistent Node API/worker; managed PostgreSQL supporting extensions/backups/TLS; approved private storage/scanner/mail. Final host/domain/region/processor choice belongs to a concrete user-reviewed M9 deployment proposal, not an implementer making silent purchases. Scale beyond one API instance only with shared rate limits (Redis candidate), worker lease tests and shared revocation semantics. No Socket.IO deployment requirement in MVP.

Observe route-template latency/error codes, provider budgets/timeouts, queue lag/dead letters, approval conflicts and audit failures with redacted request IDs. No exact location or confidential bodies in telemetry. Proposed recovery targets RPO ≤24 h/RTO ≤4 h require a restore drill; deletion tombstones are replayed before restored data serves traffic. Staging/prod require separately approved artifact, migration/config plan, provider costs, support owners and rollback procedure. An approved documentation plan provisions nothing.
