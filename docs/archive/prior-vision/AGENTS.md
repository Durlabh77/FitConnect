# FitConnect contributor instructions

## Scope and approval

Read this file and [PLANS.md](PLANS.md) before every milestone. Inspect the actual checkout, preserve existing work and follow more specific applicable instructions if added later. The user's instructions take precedence.

The current authorization is **planning documents only**. Application initialization, dependency installation, migrations and implementation have not been approved. M1 is the first proposed implementation milestone, not the current planning work. After explicit M1 approval, implement exactly M1, verify it, report and stop. Apply the same approval boundary to every subsequent milestone. Never interpret plan approval as permission to implement the entire roadmap.

No paid services, external account changes, live charges or production deployment without specific user approval. Prepare the concrete result before requesting that final approval. Do not publish through Sites or another host based on a generic skill default. Do not send messages to third parties. Do not use parallel agents unless the user or a later applicable instruction explicitly requests them.

## Required iteration behavior

1. Identify the approved milestone and list exact deliverables, dependencies and testable criteria from PLANS.md before editing application code.
2. Implement working slices with validated contracts, server authorization and durable persistence. Domain routes must not return hardcoded success or quietly substitute sample data after a provider fails.
3. Keep implementation within the approved scope. Update the relevant product/architecture/data/API/security docs when actual decisions change. Record material tradeoffs, risks and blocked dependencies.
4. Run lint, typecheck, meaningful unit/integration/E2E tests and production builds as applicable. Repeat only when changed inputs or unresolved failures justify it. Do not claim a skipped/unavailable check passed.
5. Report changed files, exact commands/outcomes, evidence, mocks and remaining issues; update the execution ledger. Stop and seek approval before the next milestone.

## Code and data conventions

- TypeScript monorepo: `frontend`, `backend`, `packages/shared`; pnpm workspaces. The user requested the frontend/backend folder names in place of apps/web and apps/api. React/Vite, Tailwind/shadcn, TanStack Query; Express/Prisma/PostgreSQL; Zod contracts; Socket.IO only when M6 is approved.
- Organize API by domain: route/schema/policy/service/repository. Authorization lives at the service boundary as well as transport middleware so workers/sockets cannot bypass it. Keep shared packages free of secrets, database clients and private ORM models.
- Strict typing; explicit public/private DTOs and allowlisted writes. Validate params, queries, bodies, env, provider responses and socket events. Stable error codes and request IDs; redact all confidential values.
- Role plus resource relationship determines access. Ownership must come from approved location grants; professional verification comes from the documented review workflow; submitted claims/applications confer no privilege.
- Use UTC absolute timestamps and IANA zones for local recurrence; never assume all clients stay in India. Use integer minor currency units and explicit ISO currency, never floating-point money.
- Prisma migrations are reviewed/committed, including raw SQL for PostGIS, exclusion constraints, partial indexes and checks. No production `db push`, automatic schema reset or editing already-applied migrations. Use parameterized SQL only.
- Use real PostgreSQL/PostGIS for transaction/geographic tests. Add concurrency tests for appointments, trials and payments; cross-account negative tests for every protected resource and socket operation.
- Normalized relations, FKs and unique constraints; sensitive data lives behind separate grants and serializers. Append-only history/audit/ledger records use correction events rather than silent rewrites.

## Product integrity

- Location is requested only after a user action; manual city/area/PIN search always works. Do not persist exact user coordinates or include them in logs/analytics by default.
- Keep external place references distinct from independently supplied partner profiles. Obey current provider field/storage/map/attribution terms; no scraping, unlicensed tiles, fabricated details or silent fallback values.
- Mark synthetic fixtures and mocked integrations visibly in development and exclude them from production/indexing. Distinguish owner-confirmed prices, credential review and external ratings; do not use one generic verified badge for all facts.
- Only confirmed partner inventory can be presented as bookable. Protect appointments with database exclusion constraints and trials with transactional capacity allocation. Cache/UI checks alone are insufficient.
- Private chat requires an eligible booking and participant grant on each operation. Admin roles grant no routine transcript access. Text only until chat attachments receive separate approval. Do not log messages, plans or health/location inputs.
- Adult-only voluntary sensitive questionnaires; purpose-specific consent, scoped professional sharing, export/deletion. Validated licensed food data, source/version/quantity/yield metadata and honest missing estimates are mandatory. Automated guidance cannot make diagnoses, prescriptions or medical promises.
- Dark navy/charcoal + lime brand across every route, mobile-first accessible controls, meaningful loading/empty/error states and licensed images. Public profiles use crawlable rendering; private and synthetic routes are noindex.
- Payments default to mock/sandbox; amount/fees computed on server, signed/deduplicated webhooks and reconciliation. Never handle raw card data or bypass approval to activate live charging.

## Local operations and secrets

Use [frontend/.env.example](frontend/.env.example) and [backend/.env.example](backend/.env.example) as separate key inventories; real values belong in the corresponding ignored local environment files or the host secret manager. Each process loads its own folder's environment file, independently of the shell working directory. `VITE_*` values are public; server secrets belong only in backend configuration. Validate only currently active provider requirements; production must reject mock identity/payment success and default credentials. Test secrets must be local/ephemeral and never copied into production. Do not print environment values or credentials in diagnostics.

Do not overwrite user changes, delete unrelated files, reset Git history, provision remote resources or auto-commit/push. Shell operations must be Windows-compatible in this workspace. Prefer `rg` for file search and `apply_patch` for edits.
