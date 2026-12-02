# FitConnect development plan

Planning baseline: 13 November 2026, Asia/Kolkata. Status: **planning documents prepared; awaiting approval for milestone 1**. No application has been initialized or implemented.

## Repository inspection and authority

The workspace was empty on inspection, including hidden entries. It was not a Git repository. No existing AGENTS.md, PLANS.md, application, manifest, lockfile, environment file or database schema was found. Ancestor instruction files were checked. Existing work must continue to be preserved if files appear later.

The current request authorizes planning documents only. Creating these documents is delivery phase 1, called **P0** below. The first proposed implementation iteration is **M1**, corresponding to delivery phase 2 in the product brief. This avoids interpreting approval of the plan as approval to build every phase.

## Required reading and document map

- [AGENTS.md](AGENTS.md): rules for each iteration and approval boundaries.
- [PRD](frontend/docs/PRD.md): product scope, user journeys, visual design, measurable requirements.
- [Architecture](docs/ARCHITECTURE.md): system boundaries, rendering, providers and operational decisions.
- [Database](backend/docs/DATABASE.md): logical schema, constraints, indexes and transaction protocols.
- [API](backend/docs/API.md): planned contracts, permission rules, errors and event protocol.
- [Security](backend/docs/SECURITY.md): threat model, privacy, retention and release controls.
- [Frontend environment](frontend/.env.example) and [backend environment](backend/.env.example): separate proposed configuration inventories; no real credentials.

User-requested organization: application folders are `frontend/` and `backend/`. Frontend owns product/UI design and web configuration; backend owns API, database, security and server configuration. AGENTS.md, PLANS.md and the shared architecture stay at the root/shared docs level because they govern both applications. `packages/shared` remains a planned shared-contract workspace. This file organization change is authorized separately from M1; application implementation still awaits approval.

## Delivery rules and definition of done

1. Obtain explicit approval of a named milestone before implementation. Approval authorizes that milestone alone. Scope changes must be recorded and approved if they expand the iteration.
2. Reinspect the repository and read AGENTS.md and this plan before every milestone. Record exact deliverables, dependencies and acceptance criteria before edits.
3. Build a usable vertical slice through UI, API, authorization and persistence where applicable. Establish minimum admin review tools in the milestone that first needs them; M9 expands these tools.
4. Resolve and pin maintained, compatible stable dependencies with a lockfile. Record actual versions and compatibility evidence; never select a prerelease through an unqualified latest tag.
5. Add unit tests for substantive rules, real PostgreSQL integration tests for constraints/transactions and Playwright tests for critical journeys. No SQLite substitute for geographic or concurrency tests. Include denied-access and failure states.
6. Run lint, typecheck, unit/integration tests, relevant end-to-end tests and production builds. A blocked check is not a pass. Report exact commands, outcomes and relevant test counts/artifacts. Check all workspaces affected by shared contracts.
7. Identify all mocks, sample records and unavailable live integrations. Use no fabricated real gyms, reviews, prices, credentials or nutrient values. Synthetic development fixtures are visibly labeled and excluded from production and indexing.
8. Report changed files, behavior, validation evidence, limitations and risks. Update this ledger and relevant docs. Stop before the next milestone and request its approval.
9. Seek separate explicit approval for paid services, external account/configuration changes, live charging and production deployment. Prepare concrete reviewable artifacts first. Staging deployment also requires approval of its actual target/account changes.

Planned root commands from M1: `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build`, `pnpm db:validate`, `pnpm db:migrate:deploy`. They do not exist in P0. M1 must document setup, run order and separate database requirements. No empty/no-test script can count as verification.

## Milestone sequence

| Iteration | Brief phase | Outcome | Prerequisites | Estimate* |
| --- | --- | --- | --- | --- |
| P0, current | 1 | Reviewable product, design, architecture, data, security and delivery plan | Repository inspection | Prepared |
| M1, proposed | 2 | Reproducible monorepo, PostgreSQL migrations, health slice, tests and CI | Plan approval; runtime/database tooling | 4–6 engineer days |
| M2 | 3 | Premium responsive marketing, shared UI and secure accounts | M1 | 6–9 days |
| M3 | 4 | Honest location search, list/map discovery, profiles and comparison | M2; provider contract decision | 8–12 days |
| M4 | 5 | Ownership claims, authorized gym management and trial inventory | M3; verification policy | 8–12 days |
| M5 | 6 | Verified professionals, schedules and conflict-safe appointments | M2, M4 booking foundations; credential policy | 10–14 days |
| M6 | 7 | Persistent authorized chat and private notifications | M5; encrypted data/key design | 7–10 days |
| M7 | 8 | Consented meal/workout plans and dietitian review | M5; licensed food mappings; safety review | 10–14 days |
| M8 | 9 | Sandbox checkout, fees, subscriptions, refunds and accounting | Core M4–M7 flows; commercial policies | 10–15 days |
| M9 | 10 | Unified admin, reporting, hardening and release candidate | M1–M8; launch approvals and operations | 12–18 days |
| M10a–c, optional | 11 | Separately approved video, engagement, referrals | M9; separate scope for each | Re-estimate per proposal |

*Planning ranges for one experienced engineer, not delivery commitments. Exclude verification operations, procurement, credential reviews, provider approvals, legal review and user approval waits. Re-estimate after M1 and every milestone. M4–M7 initially operate free confirmed sessions/trials; paid offerings are disabled until M8. Product features remain gated until their full slice passes tests.

## M1 proposal — foundation and executable contracts

**Approval requested next: M1 only.**

Exact deliverables:

- Initialize a Git repository only if still absent, without committing/pushing automatically. Create pnpm workspaces in the existing `frontend`, `backend` folders and planned `packages/shared`; strict TypeScript, ESLint, formatter, root scripts, runtime/package-manager pins, `.gitignore` and local setup README. Preserve the planning files already inside these folders. Load frontend/.env and backend/.env separately; never share backend secrets with the web workspace.
- Select stable compatible React/Vite/React Router, Tailwind/shadcn foundations, Express, Prisma/PostgreSQL adapter, Zod, TanStack Query and test versions. Add actual versions, engines and source references to ARCHITECTURE.md. Install no future payment/video/storage SDKs merely for completeness.
- Configure React Router's Vite framework integration with an SSR build and a minimal development status route. No marketing page or authentication flow yet. Use shared Zod contracts for the browser → Express → PostgreSQL health response and errors.
- Configure Express by domain, validated environment loading, structured redacted logging, request IDs, security headers, explicit local CORS and centralized errors. Provide `/health/live`, `/health/ready` and `/v1/system/status`; expose only sanitized dependency readiness.
- Set up local PostgreSQL 17 with a supported PostGIS 3.x image/version combination and `btree_gist`, preferably Docker Compose. Validate Windows setup; document direct-PostgreSQL setup if Docker is unavailable. Record extension versions and hosting requirements.
- Add Prisma configuration and minimal `User`/`UserRole` and `SystemCheck` persistence, initial SQL migration, extension migration and a deterministic nonpersonal SystemCheck seed. Future domain tables remain designs until their milestones. Seed is explicit, repeatable and development/test only.
- The system status API actually reads the SystemCheck fixture from PostgreSQL; browser renders its contract-validated status and reachable/unavailable states. No domain data or secrets appear in the response. The fixture is an operational smoke record, never a marketplace listing.
- Add meaningful Vitest tests for environment/contract validation and redaction; Supertest + real PostgreSQL tests for API validation, database success/failure and migrations; Playwright tests for status success/failure at mobile and desktop widths. Add GitHub Actions workflow source for install, migrations, lint, types, tests and builds. Do not create a remote or change GitHub settings.

Testable acceptance criteria:

1. A fresh checkout can use the pinned toolchain and `pnpm install --frozen-lockfile`; all three workspaces resolve their declared dependencies without prereleases or peer errors.
2. Fresh and repeat migration runs work on the documented database; `pnpm db:validate` passes. Repeating the seed leaves one SystemCheck fixture; initial account/role uniqueness is enforced in integration tests.
3. `/health/live` returns 200 independently of DB; readiness and system status return 503 with a sanitized error when DB is unreachable. With DB available, status reads persisted fixture data and returns the shared contract. Timeouts terminate predictably.
4. Browser status renders success and recoverable failure without console errors, horizontal overflow at 360 px, leaked config, or claiming that unimplemented product features work. SSR production response contains meaningful status HTML; no database-dependent request is required during build.
5. Missing/unsafe required environment values fail at startup with key names only. Inactive provider credentials can remain blank. A browser bundle inspection finds no server-only configuration or secrets.
6. All M1 scripts listed above pass locally, including meaningful integration/E2E suites and both web/API production builds. CI workflow is validated locally; remote CI is reported as unrun until a repository/run exists.
7. README contains exact Windows-compatible setup and verification commands; the milestone report identifies mocks (external integrations remain disabled), commands, pass/fail evidence, files and limitations. Stop before M2.

Dependencies and boundaries: Node/pnpm installation may require permission; Docker or a reachable isolated test PostgreSQL instance is required for passing database tests. Package/network access may require native approval. No external credentials are needed. Do not claim database/E2E validation if infrastructure is unavailable. A blocker report is permitted; crossing into M2 is not.

## M2 — coherent brand and secure accounts

Deliver: design tokens/components and licensed asset register; SSR/prerender marketing page; location-search component behind a feature gate until M3 supplies working discovery; registration, email verification, sign-in, reset, logout, sessions, account settings, favorites schema and role-specific dashboard shells. Only implemented actions are enabled; unavailable discovery/claim/professional routes must not become broken CTAs or pretend to accept applications. Implement privacy/consent records, export/deletion request UI and working asynchronous processing for data held by this milestone. Add admin bootstrap CLI locally and admin MFA; regular users cannot self-assign privileged roles. Approved-role onboarding becomes operational in M4/M5.

Dependencies: M1; transactional mail uses a local mailbox/mock adapter until an approved provider exists; initial policies and notices drafted. Public branding claims contain no invented adoption statistics or testimonials.

Acceptance: registration → local mail verification → login → `/me` → logout works end to end; reset is single-use and revokes sessions; CSRF, login throttling, enumeration protection and cross-account denial tests pass. Admin enrollment/login requires MFA. A deletion/export request is scoped, authenticated, tracked and fulfilled for current data. Location permission is never requested on load. UI follows PRD tokens, keyboard/focus behavior and all standard states at 360/768/1440 px. Every standard verification command passes. Stop.

## M3 — discovery, details and comparison

Deliver: manual city/area/six-digit PIN lookup and explicitly requested geolocation; bounded radius search; PostGIS queries for owned data; synthetic provider adapter plus a contract-tested Google Places/Maps adapter behind disabled-by-default configuration; attributed map/list/detail views; all specified filters with capability/missing-data treatment; up-to-three comparison and gym favorites; crawlable first-party profiles, canonical metadata and initial sitemap.

Dependencies: M2; reviewed provider terms, field/storage policy and attribution design. Live adapter use needs approved credentials/account configuration/budget. Mock map is an explicitly labeled schematic, never unlicensed tiles. For external-only search, pass supported filters upstream and post-filter only the bounded current response with incomplete-coverage disclosure. Do not promise a global sort/count from sampled provider results.

Acceptance: denied location leaves manual search usable; PIN validation and radius boundaries pass geographic fixtures; unknown prices/ratings/times remain unknown and cannot satisfy a verified-price/open-now filter; source-specific ratings stay separate; attribution survives mobile/list/compare views; compare rejects a fourth selection. An owner-supplied profile is present in initial HTML with JS disabled; external payloads are absent from database/logs/build output and sitemap. Offline/quota failure preserves first-party results with a partial-results notice. No trial availability claim appears without inventory. All checks pass. Stop.

## M4 — verified owners and capacity-safe trials

Deliver: claim submission and private evidence uploads with file validation/scanning; minimal admin approval/rejection/suspension and audit UI; organization/staff grants scoped to locations; owner management of independent listing details, equipment, amenities, hours, confirmed prices/offers and staff; trial packages, explicit slots/capacity/rules; request/confirm/cancel/history and notifications; eligible gym reviews with moderation queue/reporting.

Dependencies: M3; ownership checklist, storage adapter and incident/review policy. Local private storage and scanner simulation are development-only; real upload scanning is a production gate. Initial trial offerings are free; requests are distinct from confirmed bookings.

Acceptance: claim submission grants no edit rights; approved ownership grants exactly the reviewed locations; owner A cannot read evidence or mutate owner B's resources. Suspension removes public booking eligibility immediately. Twenty concurrent requests for five places produce at most five active allocations; cancellations release capacity exactly once; duplicate requests return the same result. No partner inventory means no bookable trial. Submitted evidence is privately accessible only to claimant/reviewer and removed by its retention job. Only a completed eligible trial permits one moderated genuine review. All checks pass. Stop.

## M5 — professionals and transactional scheduling

Deliver: trainer/dietitian application, evidence/credential review and audit; public directory/profile with real rates, languages, specialties and formats; favorites; services, recurring local availability, time off, expiring holds, timezone-aware free booking, cancellation/history and basic dispute submission/resolution UI. Reuse the booking kernel and privacy/export workers.

Dependencies: M4; professional verification rubric and cancellation policy. Credentials are issuer checked; platform verification does not imply a universal Indian professional license. No paid service can be booked until M8.

Acceptance: unverified/suspended professional cannot publish verified status or accept new appointments; transactional races yield one booking for overlapping professional intervals including service buffers and different service types. Adjacent intervals work; time-off/schedule updates serialize against bookings; completed commitments and cancellation snapshots stay immutable. Asia/Kolkata and a DST-observing IANA zone pass ambiguous/nonexistent-time tests. Users cannot enumerate others' bookings, professionals see only assigned work and minimum user data. Cancellation/refusal/dispute outcomes are recorded and announced once. All checks pass. Stop.

## M6 — durable private chat and notifications

Deliver: one-to-one conversation grants tied to confirmed professional bookings; text-only Socket.IO chat, paginated history, unread/read state, reconnect recovery, encrypted content storage and durable notifications/outbox. Provide participant blocking and participant-initiated reports with explicitly shared evidence. Private chat attachments remain out of scope.

Dependencies: M5; maintained Socket.IO-compatible backend, key management, retention and support policy. Email/push delivery is mocked unless configured; in-app delivery is real. Multi-instance release requires distributed rate limits and a supported Socket.IO adapter.

Acceptance: every socket/REST read, join, send, receipt and reconnect rechecks session + participant + grant; guessed IDs and revoked sessions/grants fail even on existing sockets. Persist-before-ack and unique client message IDs prevent duplicates across retries; disconnect/reload recovers missing history. Receipts never mark another user's messages as read or move backward. Admin has no generic transcript route. Notification previews and logs contain no message/health content. All checks including real socket integration and two-user E2E pass. Stop.

## M7 — safe personalized plans and review

Deliver: voluntary adult questionnaire and versioned purpose-specific consent; diet/preferences/allergies with private controls; editable Indian meal suggestions using cited ingredient data and measured quantities; explicit estimates/missing values; beginner/intermediate workout templates with rest days; professional sharing grants and qualified dietitian review, revision and approval. No external generative model is required; deterministic rules/templates are the baseline.

Dependencies: M5–M6; commercial reuse rights for an Indian food dataset or reviewed licensed ingredient mappings; qualified nutrition safety review. IFCT access alone is not a reuse license. USDA can cover validated mapped ingredients but does not establish Indian recipe accuracy. Missing licensed data disables nutrition calculation for those foods.

Acceptance: consent refusal still permits discovery/booking; withdrawal revokes future sensitive processing/sharing. Vegan/vegetarian/nonvegetarian preferences and allergen exclusions are honored across substitutions. Every nutrient figure traces to a dataset version and food ID; incomplete recipes never show false complete totals; quantities and cooked/raw yield are explicit. No aggressive calorie target or medical plan is generated; safety cases route to qualified care without collecting unnecessary diagnoses. Editing a reviewed plan creates a new unreviewed version. Dietitian sees only shared data and loses access when revoked. All checks and professional scenario review pass. Stop.

## M8 — payments and accounting in sandbox

Deliver: Razorpay candidate provider adapter with hosted checkout; sandbox-only end-to-end booking payment, platform fee disclosure, partner/premium subscriptions, explicitly sponsored placement labeling; signed webhooks, inbox/deduplication, reconciliation, double-entry ledger, refund/dispute workflows and payout accounting. Real payouts and paid provider products remain disabled.

Dependencies: M4–M7 stable; approved commercial/tax/refund/cancellation policy; provider marketplace onboarding and settlement/payout capabilities confirmed. Configuration/account changes need approval. Do not implement an unlicensed custodial wallet.

Acceptance: amount and currency originate on server; browser success alone never confirms payment; invalid signature, duplicate/reordered event and replay produce no extra fulfillment or ledger entries. Two requests for one paid slot cannot overbook. Expired holds plus late payment trigger refund/review, never force a conflicting booking. Partial/full refunds, failed refunds, cancellations, subscription renewal/cancel and reconciliation scenarios balance accounts; canceled future renewal retains access only to the paid-through date. No PAN/CVV/raw bank details touch FitConnect. Sandbox journey and all checks pass. Stop before live-mode approval or M9.

## M9 — release candidate and controlled deployment

Deliver: unified scoped admin queues, genuine review/report moderation, listing/claim/professional suspension, disputes/payment exceptions, audit search, privacy requests and aggregate traffic/booking/conversion/partner dashboards; accessibility/security/SEO/performance audit fixes; end-to-end matrix; retention and recovery jobs; backup/restore drill; operational runbooks; reproducible hosting and staging/production configuration artifacts. Add opted-in saved-search/transactional preference controls only to existing notification types; optional engagement stays deferred.

Dependencies: all core milestones; approved domains/providers/rights/policies; support and incident owners; India-region feasibility and processor agreements. Operational analytics is aggregate, minimal and documented; optional tracking requires consent. Production has no sample marketplace data or mock provider claims.

Acceptance: sensitive admin actions require scoped privilege, MFA/recent authentication, reason and durable audit; report review exposes only necessary evidence. WCAG 2.2 AA critical journeys pass automated checks plus manual keyboard/screen-reader review. Initial HTML/metadata/structured data and sitemap accurately reflect approved first-party profiles. Targets: p75 mobile LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 after real field data exists; prelaunch uses a documented mobile lab proxy, not claimed field results. Owned search p95 ≤800 ms and nonprovider booking p95 ≤1 s under documented 50 concurrent clients on representative staging fixtures; provider latency separately measured. No unresolved critical/high security issue; restore meets proposed RPO ≤24 h/RTO ≤4 h. Full local/staging suites and an operations checklist pass. Report pending external/production checks honestly. Stop and obtain separate approval of exact deployment target/version, budget and live payments.

## Optional milestones — proposals only

- M10a video: maintained provider comparison, permissioned rooms, expiring booking-bound room tokens, consent and no default recording; browser/device and unauthorized-room tests. Provider/account selection must be approved before connecting it.
- M10b engagement: separately bounded workout/habit tracking, optional challenges, streaks/badges, validated meal tracking and private buddy matching with mutual opt-in/block/report. Acceptance must cover sensitive visibility, stalking protections and opt-out/deletion.
- M10c referrals: separately bounded attribution, reward limits, refund clawbacks, self-referral and collusion controls; payouts only through the approved accounting model. Saved searches/personalized recommendations can be proposed here if not covered by existing notifications.

Each optional milestone requires its own detailed acceptance proposal and approval. These are not one combined implementation iteration.

## Cross-cutting risks and dependencies

| ID | Risk / impact | Mitigation and decision gate | Accountable role |
| --- | --- | --- | --- |
| R1 | Places licensing forbids treating responses as a permanent listing database | Separate external refs and independently supplied profiles; field retention matrix and adapter tests before M3 live mode | Architect + product/legal |
| R2 | Provider quotas/costs/Indian coverage affect discovery | Bounded requests/timeouts, explicit partial results, approved spend limits; owned-data search always works | Product + engineering |
| R3 | Vite/SSR/Prisma version churn or unstable latest tags | Stable-version compatibility spike in M1; pins/lockfile; inspect official release status and test PostGIS SQL support | Engineering |
| R4 | Double bookings/capacity races/payment timing | Database exclusion/locks and idempotency; parallel integration tests; payment saga/refund path | Engineering |
| R5 | Credential fraud/false claims of qualification | Issuer checks, limited evidence access, expiry/reverification, appeal and suspension; policy before M4/M5 | Trust operations |
| R6 | Indian nutrient coverage or reuse rights incomplete | Dataset license gate, source-mapped recipes and dietitian review; missing stays unknown | Nutrition reviewer + product |
| R7 | Sensitive-data exposure, stalking or unauthorized chat access | Explicit consent, coarse location defaults, grants on every operation, encryption, audit and deletion tests | Security/privacy lead |
| R8 | Indian privacy/incident obligations have phased commencement and can change | Maintain operative-date/obligation register; review Gazette/MeitY/CERT-In and processor terms before launch; no blanket compliance claim | Privacy/legal lead |
| R9 | WebSockets/workers are unsuitable for an assumed stateless host | Vercel for SSR frontend; persistent Node API/worker + managed PG/PostGIS; prove networking/region/backups at M9 | Operations |
| R10 | Marketplace payments/payouts need onboarding, tax and regulatory decisions | Sandbox until approved; server-side ledger/reconciliation; provider eligibility and settlement model gate M8/live | Finance + product |
| R11 | Local Docker/browser/network unavailable | Identify during M1; document supported alternatives; report blocked checks and resolve before accepting milestone | Engineering |
| R12 | SEO scale/indexing leaks provider or private data | SSR only publishable owned profiles, explicit noindex policies, robots and HTML tests | Engineering + design |
| R13 | Broad product scope makes large iterations unreviewable | One approved slice at a time; re-estimate and propose a split before expanding work | Product owner |

## Decisions proposed for approval

Defaults that allow implementation without purchasing or provisioning services: adults 18+ accounts, India-first with INR and Asia/Kolkata defaults, English UI with translation-ready content and professional language filters, pnpm monorepo, Node 24 supported LTS baseline, PostgreSQL 17/PostGIS, Vite + React Router framework SSR, persistent Express API/worker, Google Places/Maps candidate behind mocks, S3-compatible private storage, local email, deterministic plan generation, Razorpay sandbox candidate. No city coverage or partnership is claimed without onboarded data. Exact stable package versions are an M1 deliverable, not guessed here.

Decisions needed before their dependent live stages: pilot city and real partners (M3/M4); maps budget/license (M3); claim/professional verification and cancellation policy (M4/M5); licensed food coverage and safety reviewer (M7); fees, GST/invoicing, refunds and payout model (M8); domain/hosting/region, support owners, legal and production approvals (M9). None blocks reviewing M1.

## Execution ledger

| Iteration | Authorization | Status | Verification | Next gate |
| --- | --- | --- | --- | --- |
| P0 | User explicitly requested planning only | Eight planning files prepared and checked | PASS: file inventory, nonempty documents, relative links, code fences, table columns, unique env keys; app checks unavailable | User approval of M1 |
| File organization | User requested frontend/backend folders | Domain documents moved; environment inventory split; shared instructions retained at root | PASS: 9 files, relative links, fences/tables, unique per-file environment keys, all 79 original keys retained, no frontend secrets; no application code | M1 still requires approval |
| M1 | Not yet granted | Proposed, not started | Not run | Approve M1 |
| M2–M9 | Not granted | Planned | Not run | Separate approval per milestone |
| M10a–c | Not granted | Optional proposals | Not run | Separate scope + approval |

P0 verification used read-only PowerShell checks (`Get-ChildItem -Recurse -Force -File`, `Get-Content -Raw -Encoding UTF8`, `Test-Path`, and regex validation of local Markdown links, fences, table delimiters and environment keys), plus `rg` consistency searches. The initial `git rev-parse --show-toplevel` returned not-a-repository, as expected for the empty workspace. No `pnpm` commands, application tests, production builds, package installation, Git initialization, migrations or deployment were run during planning. Source references for provider/dependency/legal decisions are linked in the architecture and security documents; they must be rechecked at their implementation/launch gates.
