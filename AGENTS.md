# FitConnect contributor instructions

## Current scope and authorization

Read this file and [PLANS.md](PLANS.md) before every milestone. The latest user-approved MVP plan supersedes the earlier broad vision and folder names. Canonical planning documents live in [docs](docs/PRD.md). The approved application layout is `apps/web`, `apps/api`, `packages/shared`.

The user authorized implementation of the revised plan, requiring **one milestone per iteration and a review stop after each milestone**. **Milestones 1–3 are complete; M4 implementation and offline checks are verified, but overall M4 live acceptance remains BLOCKED. M5 is not approved or started.** [M4_REPORT](docs/M4_REPORT.md) records 53 unit/HTTP, four real PostgreSQL and 52 desktop/mobile browser tests, five widths, axe, static/build/install and isolated startup evidence. Google credentials, paid API/map use, account/billing activation, actual SDK/provider smoke and deployment remain unapproved/unverified. No automatic live calls. Preserve the [M3 evidence](docs/M3_REPORT.md), distinct local/test demo mode and /api convention. The owned-catalog boundary is intentionally empty; actual records, claims and trials remain later scope. Stop for review before any live activation or next milestone.

Prior files are preserved under [docs/archive/prior-vision](docs/archive/prior-vision/README.md). Archived AGENTS.md/PLANS.md are historical artifacts only: do not use their scope, milestones or instructions for active development. The existing HTML concept is historical design exploration, not a working application or an accepted MVP specification.

## Product boundaries

- MVP: real gym discovery, public details, comparison of up to three gyms, accounts/favorites, verified ownership, independent partner records, free partner trial requests, reviewed professionals and consultation requests, role dashboards, minimal moderation/audit and transactional email.
- India-wide discovery; only individually onboarded verified partners accept trial requests. Adults 18+ can register/request; anonymous browsing remains open. English UI, INR and Asia/Kolkata defaults with IANA timezone support.
- Trial and consultation requests are **pending until approved**. Pending requests reserve no inventory. Confirmation checks availability and allocates transactionally; never label submission as a confirmed appointment.
- Defer chat/video, online payments/subscriptions, automated nutrition/workout recommendations, food logging, challenges/referrals/community and advanced analytics. Do not install those SDKs, implement their routes, or collect their sensitive data in the MVP.
- Google setup is not available/approved. Implement a documented adapter and offline tests when its milestone is approved, but live acceptance remains blocked until approved account/credentials/usage and smoke tests exist. Synthetic fixtures must be visibly labeled and excluded from production/indexing.

## Engineering rules

1. Before edits, inspect the checkout and state the approved milestone's deliverables, dependencies and acceptance criteria. Preserve user changes and the historical archive.
2. Deliver working vertical slices through UI, validated shared contracts, server authorization and persistence. Hide future actions until their slice works; no disconnected success screens.
3. Use maintained compatible stable packages, exact runtime/package-manager pins and a lockfile. Verify release status and engines at milestone 2; never infer stability from `latest` or an old example.
4. API modules use routes/schemas/policies/services/repositories. Service authorization is authoritative for both HTTP and workers; browser guards are UX only. Keep ORM models, secrets and private DTOs out of shared/browser packages.
5. Validate params/query/body/env/provider responses with Zod; reject unexpected write fields. Use allowlisted response serializers, consistent safe errors and bounded pagination. Public API prefix is `/api`, replacing the archived `/v1` proposal.
6. Role plus current resource relationship/state determines access. Pending claims/applications confer no edit/verified privileges. Managers see only granted gym branches; professionals see assigned work; admin permissions are scoped, MFA protected and audited.
7. Use PostgreSQL FKs/checks/uniques, row locks and professional exclusion constraints. UTC instants, IANA local schedules, integer minor currency units. Prisma SQL migrations cover unsupported constraints/PostGIS and use parameterized SQL only.
8. Use real PostgreSQL/PostGIS for geographic/concurrency tests. No SQLite replacement, production data in tests, `db push`, schema reset or destructive database commands without approval. Preserve applied migrations; use additive changes and reviewed recovery plans.
9. Run lint, typecheck, relevant unit/integration/E2E tests and production builds for implementation milestones. Check docs/configuration for milestone 1; application checks are unavailable, not passed. Report exact commands, evidence, limitations and manual checks. Stop before the next milestone.

## Trust, privacy and operations

- Request location only following an explicit action; keep manual city/area/PIN search available. Never log/persist precise user coordinates by default. Use approved geocoding; no scraping or unlicensed map tiles.
- External references and independently maintained partner facts stay separate. Persist only permitted identifiers by default; provider payloads are transient/no-store. Preserve required attribution and source links in list/map/detail/compare. Missing facts stay unknown; source ratings must not be merged into invented FitConnect ratings.
- Ownership and qualification require independent documented review, expiry/reverification where relevant and no self-approval. Private evidence uploads require quarantine, MIME/size validation, scanning, authorized downloads and retention enforcement.
- Use secure opaque cookie sessions, CSRF/Origin checks, CORS allowlists, rate limits, safe headers and redacted logs. No passwords/session tokens, provider secrets, private evidence, booking narratives or precise coordinates in logs or browser storage.
- Root [.env.example](.env.example) is an inventory, not a runtime dotenv file to load into both apps. Milestone 2 creates separate app-specific examples/loaders. Web receives public/SSR-safe values only; backend secrets remain API/worker only. Fail closed on unsafe production configuration.
- No paid API calls, external account/configuration changes, messages to third parties, live deployments, live charges or destructive operations without specific authorization. Prepare concrete reviewable artifacts first; native execution approvals still apply.
- No sub-agents unless the user or a later applicable instruction explicitly requests delegation. Do not auto-commit/push, reset history or delete unrelated work. Use Windows-compatible commands, `rg` for searches and `apply_patch` for edits.
