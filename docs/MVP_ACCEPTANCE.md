# FitConnect MVP acceptance and verification matrix

## M4 verification scope

| Case | Required behavior | Acceptance evidence boundary |
| --- | --- | --- |
| AC-D01 | Nearby/Text/Details use current documented URLs, bodies, masks and supported gym types; distinguish pagination | Offline transport and HTTP-contract tests; actual Google response still BLOCKED |
| AC-D02 | Manual India candidates are chosen before Nearby; location prompt occurs only on explicit click; coordinates stay out of browser URLs/storage/logs | Browser fixture journey, Zod/privacy/HTTP tests; real geocoder/device accuracy BLOCKED |
| AC-D03 | Radius bounds, returned-data filters/sorting and incomplete coverage are honest | Shared/unit and responsive browser tests; no claim of full locality coverage |
| AC-D04 | Lazy Google-compatible map shares card selection; one map instance updates/disposes correctly | Explicit synthetic marker UI + local SDK-double lifecycle tests; actual Google SDK/branding/CSP/origin restrictions BLOCKED |
| AC-D05 | Current details/photo credits and max-three comparison have proper unknown/missing states | Deterministic provider HTTP/UI tests, Googleusercontent request intercepted; real details/photos BLOCKED |
| AC-D06 | No restricted persistence, fake partners, unauthorized paid calls or destructive DB changes | Source/DB regression and env/key gates; owned repository empty until M5 |
| AC-D07 | Timeout/auth/quota/rate/config/network errors are safe; retry/cancellation/circuit/cost limits work | Unit/HTTP/browser error tests; real quotas/billing and deployment ingress logs BLOCKED |
| AC-D08 | All required static, unit, PG, build, browser, responsive/accessibility checks pass and M2/M3 remain intact | Exact results in [M4_REPORT](M4_REPORT.md); not a production-readiness claim |

G1–G6 in [INTEGRATIONS](INTEGRATIONS.md) and approved bounded live search/map/detail verification are required before declaring M4 complete. Stop before M5.

This is the release contract, not a claim of completed marketplace functionality. M1 planning is complete; M2 verifies the foundation/status slice in [M2_REPORT](M2_REPORT.md). The functional marketplace cases below remain **NOT RUN** until their owning milestones. [PLANS.md](../PLANS.md) assigns exact deliverables/dependencies and [M1_REPORT](M1_REPORT.md) records historical document verification.

## Traceability and functional scenarios

M2 detailed-brief acceptance is separate from marketplace release acceptance:

| Case | Foundation behavior | Verification |
| --- | --- | --- |
| AC-F01 | SSR homepage shell and all seven requested preview paths are reachable without claiming operational search/accounts | Component tests and desktop/mobile browser navigation |
| AC-F02 | Mobile disclosure supports keyboard, Escape/focus return and closes after navigation; 360/1440 px views do not overflow | Playwright and visual screenshot inspection |
| AC-F03 | Typed health client validates real API/DB responses and safely handles network, HTTP and schema failures | Unit, real PostgreSQL integration and browser diagnostics/retry tests |
| AC-F04 | Both diagnostics routes are denied in production and absent from public navigation | Built production server browser tests; local/test/staging/production environment unit tests |
| AC-F05 | Health aliases, generic errors, reusable request validation and bounded rate limits with retry metadata work | Supertest, Zod validation/config tests and real database alias checks |
| AC-F06 | Frozen install, lint, formatting, strict types, migrations/seed, tests and production builds pass | Exact commands/results in M2_REPORT; unexecuted Docker/remote CI remain explicit limitations |

M3 preview acceptance is also separate from live marketplace release:

| Case | Synthetic preview acceptance | Evidence |
| --- | --- | --- |
| AC-P01 | Coherent premium SSR homepage, meaningful titles/descriptions, local responsive images and honest source labels | Browser SSR/image checks, component tests, asset register and screenshots |
| AC-P02 | Manual query/PIN validation → typed demo API → restored location/filter/sort URL state | Shared and Supertest tests; browser search/refresh journey |
| AC-P03 | ALL selected known facilities match; missing price/rating/hours never match positive filters | Shared filter tests and price/amenity/equipment browser journey |
| AC-P04 | Details expose unknown facts, unavailable directions/trials and real 404 for missing ID | API and browser detail tests |
| AC-P05 | Max three unique comparisons, accessible fourth-selection feedback, URL-restored table and removal | Shared/Supertest and browser comparison tests |
| AC-P06 | Optional location on click only; denial retains manual entry; coordinates absent from URLs/HTML | Browser success/denial adapters; no paid provider used |
| AC-P07 | List remains usable; map is explicitly non-live with no tiles/false pins | Browser toggle and component tests |
| AC-P08 | Searchable sample directories/profiles never imply reviewed credentials or available consultations | Browser specialty/format/search/profile cases |
| AC-P09 | Responsive at 360/390/768/1024/1440 px; drawer Tab cycling/Escape/focus return; labeled controls | Browser responsive and keyboard cases; axe tagged WCAG 2 A/AA, 2.1 AA and 2.2 AA scans |
| AC-P10 | No demo rendering or API access in staging/production; noindexed preview; generic retry states on actual API/DB failure | Environment/Supertest, built production exclusion and outage browser cases |
| AC-P11 | M2 health, schema/migrations/seed, real DB and strict quality checks remain intact | [M3 report](M3_REPORT.md) final command evidence |

The functional live marketplace cases below remain NOT RUN; synthetic previews do not satisfy them. Automated axe and keyboard checks do not replace a full assistive-technology/manual accessibility audit.

| Case | Requirement / journey | Owner milestone | Testable result |
| --- | --- | --- | --- |
| AC-D01 | FR-01 / J-A | M3/M4 | No location prompt/search on mount; explicit geolocation works and denial retains manual city/area/PIN flow |
| AC-D02 | FR-01 / J-A | M3/M4 | Invalid PIN gives field error, ambiguous candidates require selection, valid no-result location stays empty |
| AC-D03 | FR-01 / J-A | M4 | Nearby/Text/Details/Geocoding requests use documented endpoints/methods/server masks and bounded radius; actual approved live checks pass |
| AC-D04 | FR-01/02 / J-A | M4/M5 | Selected list/map result matches; mandatory attribution survives list/detail/compare/mobile; no unlicensed tile fallback |
| AC-D05 | FR-02 / J-A | M4/M5 | Unknown price/equipment/amenities cannot match positive filters; membership term is explicit; bounded external coverage is disclosed |
| AC-D06 | FR-03 / J-A | M5 | Reviewed provider-ID link deduplicates same branch without copying external fields into owned data |
| AC-D07 | FR-03 / J-A | M5 | Comparison supports up to three, rejects fourth, keeps source ratings and annual/monthly terms distinct |
| AC-D08 | FR-01/03 / J-A | M4/M5 | Timeout/quota yields retriable error or partial owned results; never silent demo-as-live fallback or invented count |
| AC-D09 | FR-01/03 / J-A | M4/M5 | External payload absent from DB/logs/durable cache/SSG/sitemap; public partner facts have independent provenance |
| AC-A01 | FR-04 / J-B | M6 | Adult registration→private test mailbox verification→login→own account→logout works; under-18 request onboarding refused |
| AC-A02 | FR-04 / J-B | M6 | Generic recovery, single-use/expired token, reset session revocation and no automatic elevated login pass |
| AC-A03 | FR-04 / J-B | M6 | CSRF/CORS/origin/session expiry/rotation/rate-limit cases pass; secrets absent from browser storage/bundle |
| AC-A04 | FR-04 / J-B | M6 | Saved partner/external favorites scoped to self; external favorite stores permitted ID only; logout clears private caches |
| AC-A05 | FR-04/10 / J-E | M6/M7 | No client privileged-role assignment; admin MFA/recent auth required; session/grant revocation affects next operation |
| AC-A06 | FR-11 / J-B | M6–M9 | Own export/deletion finishes for each introduced domain; cross-user/export expiry/restore tombstone tests pass |
| AC-O01 | FR-05 / J-C/E | M7 | Claim submission grants no edit rights; claimant cannot approve own application; conflicts require manual review |
| AC-O02 | FR-05/06 / J-C | M7 | Approval grants reviewed branch only; owner A cannot read/edit gym B, memberships, slots, staff or evidence |
| AC-O03 | FR-06 / J-C | M7 | Independent profile, actual owner-confirmed term/price, equipment, amenities and overnight/holiday hours persist and display honestly |
| AC-O04 | FR-05/10 / J-C/E | M7 | Suspended/expired authority blocks new requests/approvals immediately and keeps existing history/notifications |
| AC-O05 | FR-05/10 / J-C/E | M7 | Decision reason/version/MFA/method recorded with audit atomically; audit failure rolls action back |
| AC-T01 | FR-07 / J-B/C | M7 | Verified user request returns PENDING and consumes zero inventory; confirmation label appears only after committed owner approval |
| AC-T02 | FR-07 / J-C | M7 | Twenty pending requests for capacity five reserve zero; concurrent approvals produce at most five allocations |
| AC-T03 | FR-07 / J-B/C | M7 | Replayed submit/decision/cancel is idempotent; changed payload same key conflicts; one confirmed cancellation releases once |
| AC-T04 | FR-07 / J-B | M7 | Full-at-approval returns conflict, leaves pending unchanged and sends no false confirmation |
| AC-T05 | FR-07 / J-B/C | M7 | Nonpartner/suspended/expired offer blocks request; capacity cannot shrink below allocations; stale edit fails |
| AC-T06 | FR-07 / J-B/C | M7 | Pending expires at start even if worker delayed; allowed cancel before start and completion/no-show after end preserve history |
| AC-T07 | FR-07/10 / J-B/E | M7 | User sees own status/history, branch manager scoped attendees; complaint/support decisions are minimum-data/audited |
| AC-T08 | FR-10 / J-B/E | M7 | One eligible completed own trial permits one moderated review; no self/conflicted/unverified fabricated review |
| AC-P01 | FR-08 / J-D/E | M8 | Only current reviewed/published professionals display verified/profile/featured status; no self credential approval |
| AC-P02 | FR-08 / J-D/E | M8 | Private credential evidence denied to unrelated users; expiry/suspension blocks new requests/confirmation |
| AC-P03 | FR-09 / J-D | M8 | Pending consultations reserve no interval; concurrent overlapping confirmations yield at most one |
| AC-P04 | FR-09 / J-D | M8 | Different services for same professional share conflicts/buffers; adjacent valid intervals accepted |
| AC-P05 | FR-09 / J-D | M8 | Availability/time-off writes serialize with approval; existing confirmed commitment never silently moved |
| AC-P06 | FR-09 / J-D | M8 | Asia/Kolkata and DST-observing zone tests cover explicit offsets, ambiguous/nonexistent local times and UTC round trip |
| AC-P07 | FR-08/09 / J-D | M8 | Actual rates/terms snapshots informational only; requester and professional see assigned data/status, no checkout/chat/health plan |
| AC-N01 | FR-11 / J-B/C/D | M6–M8 | Domain commit precedes email; private local mailbox works; retry/dedupe/dead-letter and safe in-app notice tests pass |
| AC-S01 | FR-04/10/11 / all | M6–M9 | Every protected endpoint tested for allowed and denied account/resource/grant relationship and mass assignment |
| AC-S02 | FR-01/11 / J-A | M4–M9 | Exact coordinates absent from browser history/canonical/gateway/API/APM logs; server keys absent from web |
| AC-S03 | FR-05/08 / J-C/D/E | M7/M8 | Oversized/wrong-MIME/unscanned/traversal/cross-user/expired downloads fail; original evidence never public |
| AC-S04 | FR-10/11 / J-E | M9 | Redacted append-only audit, scoped queues, independent reviewers and no generic transcript/SQL/admin impersonation endpoint |
| AC-S05 | FR-11 / all | M9 | Retention/purge/processor/restore jobs meet documented schedule and narrow holds; no dummy privacy completion |
| AC-S06 | FR-10/12 / all | M9 | No open critical/high security issue; approved operative legal/provider/processor register and incident/restore drill |
| AC-Q01 | FR-12 / all | M3–M9 | 360/768/1440 px plus 200% zoom, keyboard/focus/screen-reader flows, all loading/empty/error/suspension states pass |
| AC-Q02 | FR-12 / J-A/D | M5/M8/M9 | Published owned gym/pro profiles meaningful with JS disabled; canonical/structured data/sitemap truthful |
| AC-Q03 | FR-12 / all | M9 | External/demo/private/search combinations noindex as specified; no mass-generated location SEO pages or leaked provider content |
| AC-Q04 | FR-12 / all | M9 | Documented staging load/mobile lab and recovery targets below pass; field metrics distinguished from lab proxies |

## Verification by layer

- Unit/Vitest: shared Zod contracts, safe DTOs/redaction/config, field-mask selection, missing facts/filter semantics, terms/timezone/state transitions, eligibility and idempotency decisions. Test substantive rules rather than mirroring trivial implementation.
- Integration/Supertest + real PostgreSQL/PostGIS: fresh/upgrade migrations/FKs/uniques, geospatial boundaries, sessions/CSRF, cross-tenant policies, approval/cancel races, exclusion constraints, outbox/audit rollback, privacy jobs and provider HTTP contracts. SQLite/in-memory checks cannot prove these invariants.
- Playwright: J-A through J-E using actual web/API/isolated DB/local private mail and synthetic test data, with mobile/failure/denied-access cases. Real Google smoke checks are a distinct approved suite and must not incur paid calls by default.
- Manual: keyboard/screen reader, geolocation denial on device, map/list attribution and photo credits, independent review rubric, actual provider setup restrictions, privacy/support notices and deployment/restore runbooks.
- Documentation/config for M1: required canonical set, relative links, fences/tables, unique env keys, no active deferred routes/stale app paths, archive/preview hashes and no accidental app setup. See M1_REPORT for actual outcomes.

## Performance and operational release gates

Proposed production mobile field p75 targets: LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 when real field samples exist. Before release, use a documented mobile lab proxy with network/device/build parameters and never label it measured field performance. Lazy-load map/large imagery, reserve skeleton geometry and use responsive assets.

Staging load: 50 concurrent clients, representative independently seeded test partner records (at least 10,000 synthetic owned profiles for load-only isolated environment), warmed owned search p95 ≤800 ms and nonprovider approval p95 ≤1 second; no over-allocation/data leaks/deadlocks left unresolved. Separate cold/Google/geocoding latency and failures rather than hiding them inside owned targets. Test fixtures are never published as real listings. Record hardware/region/sample size/method and sanitize outputs.

Recovery: measured RPO ≤24 h/RTO ≤4 h; encrypted backup restore to restricted environment, tombstone replay before serving, booking allocation reconciliation and outbox dedupe. Provider spend limits, dead-letter and audit/confirmation conflict alerts must exist before live release. Targets require evidence, not a readiness assertion in documentation.

## Milestone and release status rules

Each application milestone must pass lint, typecheck, relevant unit/integration/E2E and production builds; record exact commands/counts/artifacts and manual limits. Remote CI requires an actual remote run; local workflow source validation is not remote success. M1 has documentation tests only; application tools/manifests do not exist and those checks are N/A.

M4 real discovery is blocked until G1–G6 pass. Mock adapter success does not clear it. M9 also needs approved live email/storage/scanning, actual partner/professional data/rights, support/privacy operations, security/SEO/accessibility review and authorized staging E2E. Any missing gate remains blocked; do not declare a production-ready MVP. Staging/production account changes/deployment and paid API usage require separately approved targets/artifacts/budgets. No milestone approval authorizes all later milestones.
