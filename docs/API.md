# FitConnect MVP REST contracts

## M4 implemented public discovery

Canonical **/api** is retained from M1–M3; the brief's presumed `/api/v1` is not introduced for business routes. These anonymous read endpoints never accept ownership, bookings or account writes. Google activation is separately gated; see [INTEGRATIONS](INTEGRATIONS.md).

| Method / path | Validated input | Response |
| --- | --- | --- |
| GET /api/locations/resolve | q, 2–120 chars; numeric input must be an Indian six-digit PIN | data: up to five provider-returned India candidates, including approximate flag and point; user chooses before Nearby |
| GET /api/gyms/nearby | lat [-90,90], lng [-180,180], radius metres in 2000/5000/10000/15000/20000 (default 5000) | data: up to 20 current gyms, meta coverage BOUNDED_PROVIDER_RESULTS, pagination NONE, null continuation |
| GET /api/gyms/search | query 2–120 chars, optional paired lat/lng, radius as above, bounded pageToken | data: up to 20/page, meta pagination TEXT_SEARCH and nextPageToken; same search/bias required for continuation |
| GET /api/gyms/place/:placeId | conservative external ID 3–256 alphanumeric/underscore/hyphen | data: current detail DTO or typed 404 |
| GET /api/gyms/compare | ids, one to three distinct g:placeId identities | data: requested identity + current gym, or unavailable marker for a missing place; provider failures remain errors |
| GET /api/gyms/place/:placeId/photo | name: matching places/{id}/photos/{reference} | data.url: approved HTTPS Googleusercontent URL; explicit action, no photo proxy/cache |

Unknown parameters, empty/invalid coordinate strings, one-sided bias, unsupported radii and Nearby pageToken return 400. DTOs expose source GOOGLE/TEST, fetchedAt, required identity, nullable facts, source links/credits and a **separate** validated partner object (null in current runtime). IDs are g:providerId in web routes; internal future UUIDs remain separate. Distances are transient straight-line estimates, not routes/travel time. No provider or location DTO is persisted.

Lists include meta.requestId, source, coverage, pagination, nextPageToken and warnings; no invented owned-page cursor. All responses are no-store. Error uses the existing `{error:{code,message,requestId}}` schema. Configuration disabled→503 PROVIDER_NOT_CONFIGURED; auth→503 PROVIDER_AUTH_FAILED; quota/budget→429 PROVIDER_QUOTA_EXCEEDED; IP/concurrency limit→429 RATE_LIMITED; network/circuit→503 PROVIDER_UNAVAILABLE; deadline→504 PROVIDER_TIMEOUT; malformed upstream/identity→502 PROVIDER_INVALID_RESPONSE; missing/non-gym place→404 NOT_FOUND. Errors never include upstream bodies, keys or raw URLs. 429 includes Retry-After; provider backoff pauses upstream requests. No results is 200 with data [], never demo replacement.

The browser uses **POST /resources/discovery** on the web origin with strict shared discriminated actions resolve/nearby/text/details/compare/photo. The web handler enforces exact Origin, JSON and a 12 KB cap, forwards a typed server-to-server read, validates the response, and returns no-store/noindex. This keeps precise user coordinates out of browser request/navigation URLs and logs. No credentials/cookies are needed. The API still accepts the specified server GET requests; operators must disable query capture in upstream infrastructure/APM/access logs before live traffic. GET /resources/maps-config exposes only approved public browser key/map ID when explicitly enabled, or disabled/test flags; server keys never cross this boundary.

Future tables/endpoints below remain plans unless already evidenced in M2/M3/M4 reports.

Canonical prefix **`/api`**; archived `/v1` routes are superseded. M2 additionally supports `/api/v1/health` as a compatibility alias requested by the detailed foundation brief; this does not version future business endpoints. These are planned contracts, introduced by the owning milestone. [Database](DATABASE.md), [security](SECURITY.md) and [journeys](USER_JOURNEYS.md) define state/access rules. Shared Zod schemas become executable deliverables during implementation; OpenAPI remains planned.

## Request, response and error conventions

HTTPS outside local development, JSON, strict schemas for params/query/body/env/upstream responses. Reject unexpected write fields and unrecognized filter/sort values. Default JSON cap 256 KiB; search text ≤120 characters; review ≤5,000; route-specific smaller limits take precedence. UUIDs do not authorize access.

Success `{data, meta:{requestId}}`; list adds `{page:{nextCursor,hasMore}}`. HTTP 204 has no body. Error `{error:{code,message,requestId,details?:[{path,code}]}}`, with safe codes/paths only, never private input or upstream/SQL stack. Use 400 invalid query/cursor, 401 absent/expired session, 403 denied action/CSRF, 404 missing or concealed cross-account target, 409 stale version/idempotency/state/capacity conflict, 413 too large, 422 ineligible well-shaped request, 429 with Retry-After, 502 bad upstream response and 503 unavailable. Recovery always 202 with the same generic shape.

Pagination default 20/max 50; stable keyset cursor binds scope/filter/sort and expiry. Provider limits/tokens differ and are returned in a separate provider page object; never claim a global total/cursor. Radius 1–50,000 meters; filter ALL selected known amenities/equipment; price filter includes membership term and only current owner-confirmed values. Positive filters exclude unknown values; coverage metadata reports unsupported/incomplete external filtering.

Gym reference transport: `p:<uuid>` for partner profiles and `g:<Google place ID>` for external references, URL encoded. Details/compare decode and validate source; no client-controlled upstream host. Slugs are a separate public owned-profile lookup, not arbitrary database identifiers. Compare is registered before `/:id`.

RFC3339 UTC response instants plus IANA presentation timezone; booking inputs require explicit offset and server validation. Money shape `{amountMinor:149900,currency:"INR"}` is an illustrative integer contract, not a real price. Server resolves actor/resource/service duration/end/rate/status and snapshots accepted rules; never trusts client ownership, price or confirmation state.

Idempotency-Key required for create trial/consultation, confirm/reject/cancel and privacy-export/deletion commands; actor+operation scoped, same payload replays result, changed payload conflicts. Version/If-Match required for mutable content and decisions. No arbitrary status PATCH. Private and external payloads are no-store; only approved independently supplied public DTOs may have reviewed cache headers.

## Public discovery and profiles

| Endpoint | Input / access | Result and integrity |
| --- | --- | --- |
| `GET /api/locations/resolve` | Public, bounded q city/area/PIN, India scope | Licensed geocoding candidates; no auto geolocation; transient coordinates |
| `GET /api/gyms/nearby` | Public, lat/lng/radius/filter/sort/source cursors | Separate partner/provider arrays, coverage/attribution; no unrestricted total |
| `GET /api/gyms/search` | Public, bounded q + selected area or coordinates/radius | Text Search + owned search; explicit ambiguous location state |
| `GET /api/gyms/compare` | Public, repeated ids query values, max three typed refs | Same source-safe public DTOs; reject fourth; no private fields |
| `GET /api/gyms/by-slug/:slug` | Public published partner only; before `/:id` | SSR-owned DTO + stable typed reference; no external content cache |
| `GET /api/gyms/:id` | Public typed gym ref | Partner DTO or transient attributed Place Details; unknown fields null |
| `GET /api/gyms/:id/trial-offers` | Public partner ref only | Active verified free offers/slots with requestable/unknown/full states; never a reserved place promise |
| `GET /api/gyms/:id/reviews` | Public owned target | Published genuine first-party reviews, separate from provider rating |
| `GET /api/professionals` | Public published/verified; profession/languages/specialties/format/rate/availability filters | Bounded directory with actual informational rates; no unreviewed badge |
| `GET /api/professionals/by-slug/:slug` | Public; before `/:id` | SSR public DTO only |
| `GET /api/professionals/:id` | Public published/verified | Safe public credentials summary, not documents/private contact |
| `GET /api/professionals/:id/availability` | Public service + bounded date range | Advisory UTC slots/IANA zone; no client identities |
| `GET /api/professionals/:id/reviews` | Public | Published genuine first-party content only |

No GET request mutates a booking or user location. Since exact coordinates appear in nearby/search query strings, gateway/API/APM logs must discard/redact them before ingestion; the UI never navigates to such exact-coordinate URLs or puts them in canonicals. Independent SSR API reads contain no user cookies.

Result DTOs include typed identity, source mode LIVE/DEMO, publishable partner fields, optional permitted external section, source-specific rating, fetched time, independently confirmed field dates, required attribution/source links, nullable facts and trial eligibility/reason. Do not merge all fields into one misleading verified record. Linked external/partner results are deduplicated by reviewed provider ID, preserving both provenance sections. Partially failed search can return 200 with owned results and a warning; provider-only failure returns a safe retriable error, never fake-live fallback.

## Identity, favorites, notifications and privacy

Every authenticated route checks active session/account; mutations additionally check CSRF and exact Origin. Anonymous login/register/reset use bounded preauth synchronizer-CSRF sessions. No wildcard credentialed CORS.

| Endpoint | Policy / validation | Behavior |
| --- | --- | --- |
| `GET /api/auth/csrf` | Approved browser origin, bounded preauth or own active session | Issue no-store session-bound token |
| `POST /api/auth/register` | Preauth CSRF, adult attestation, email/password/notice acknowledgment | USER only; generic accepted response and verification email |
| `POST /api/auth/verify-email` | Purpose-bound single-use token + preauth CSRF | Atomic verification, no privilege escalation |
| `POST /api/auth/login` | Preauth CSRF, rate limits, generic failures | Rotate opaque cookie; admin MFA challenge before privileged actions |
| `POST /api/auth/mfa/enroll`, `/confirm`, `/verify` | Own recently authenticated/enrolling/challenged session as appropriate | Encrypted TOTP, replay-safe step; one-use recovery codes |
| `POST /api/auth/logout` | Own session + CSRF | Revoke session and clear exact cookie, 204 |
| `POST /api/auth/recovery/request`, `/complete` | Preauth CSRF; generic request response; single-use token/new password on complete | Reset revokes sessions; no automatic elevated login |
| `GET/PATCH /api/me` | Own; profile allowlist/version | No client role/status/verification writes |
| `GET /api/me/sessions`, `DELETE /api/me/sessions/:id` | Own target; reauthentication for revoke-all | Coarse devices, no tokens |
| `GET /api/me/favorites` | Own | Typed references; no persisted external payload |
| `PUT/DELETE /api/me/favorites/gyms/:id` | Own; valid typed gym target | Idempotent favorite/unfavorite |
| `PUT/DELETE /api/me/favorites/professionals/:id` | Own, available with M8 | Published target or explanatory unavailable saved state |
| `GET /api/me/notifications`, `POST /api/me/notifications/read` | Own, bounded owned IDs | Safe reference/template; idempotent read |
| `GET/PATCH /api/me/notification-preferences` | Own, category validation | Necessary transactional vs optional marketing settings distinct |
| `GET/POST /api/me/privacy-requests`, `GET /api/me/privacy-requests/:id` | Own; recent reauth + idempotency for export/deletion | Real asynchronous scoped processing/status |
| `POST /api/me/privacy-requests/:id/download` | Own completed unexpired export + recent reauth | Authorized short-lived download; no-store |

## Gym claims, owner management and trials

| Endpoint | Required relationship / permission | Behavior |
| --- | --- | --- |
| `POST /api/gyms/:id/claims` | Verified adult claimant; typed partner/external ref | Submit own evidence-linked claim; grants no edit rights |
| `GET /api/me/claims`, `GET /api/claims/:id` | Claimant owns record or CLAIMS_REVIEW | Safe own/reviewer DTOs; no broad evidence access |
| `POST /api/claims/:id/withdraw` | Own eligible state | History + retention update |
| `POST /api/uploads/intents`, `POST /api/uploads/:id/finalize` | Authorized typed claim/credential/gym parent and same uploader | Quarantine/type/size/scan validation, no public evidence URL |
| `POST /api/uploads/:id/download` | Recheck private parent relationship/reviewer permission | Short-lived signed URL, audit sensitive access |
| `GET /api/owner/gyms` | Active branch grants | Authorized locations only |
| `GET/PATCH /api/owner/gyms/:id` | Own branch MANAGE_CONTENT + version for writes | Independent allowlisted profile/provenance, no provider-copy permission |
| `PUT /api/owner/gyms/:id/amenities`, `/equipment`, `/hours` | MANAGE_CONTENT for that branch | Catalog/hours exceptions validated; unknown not default false |
| `GET/POST /api/owner/gyms/:id/memberships`, `PATCH .../memberships/:membershipId` | MANAGE_PRICES + composite gym scope/version | Owner-confirmed versioned terms; archive old terms |
| `GET/POST/PATCH /api/owner/gyms/:id/offers` | MANAGE_PRICES, same-gym membership link | Independently real terms/validity |
| `GET/POST /api/owner/gyms/:id/trial-offers`, `PATCH .../:offerId` | MANAGE_TRIALS + same branch/version | Free offers/rules/status |
| `GET/POST /api/owner/gyms/:id/trial-slots`, `PATCH .../:slotId` | MANAGE_TRIALS, offer/slot branch check/version | Capacity cannot shrink below allocations or move accepted commitments |
| `GET/POST /api/owner/gyms/:id/team`, `PATCH .../:memberId` | MANAGE_TEAM, no grant broader than inviter | Scoped staff grants; no admin self-assignment |
| `POST /api/gyms/:id/trials` | Verified adult user, partner only; offerId/slotId/accepted rules + idempotency | 201 PENDING, zero capacity reserved; no trial for external-only ref |
| `GET /api/me/trials`, `GET /api/trials/:id` | Customer owns target; assigned branch manager or authorized support for detail | Role-specific minimal DTO/history |
| `POST /api/trials/:id/cancel` | Customer/assigned manager per timing; idempotency/version | Pending or confirmed before start; release allocation only if confirmed |
| `GET /api/owner/gyms/:id/trials` | MANAGE_TRIALS for that gym | Minimum attendee/request information |
| `POST /api/owner/gyms/:id/trials/:requestId/decision` | Same-gym MANAGE_TRIALS + reason/version/idempotency | Confirm/reject/complete/no-show; atomic capacity/history/audit/outbox |

Initial submission snapshots offer rules and slot/eligibility, but does not promise inventory. Confirmation conflict returns `409 SLOT_UNAVAILABLE`, no new confirmation notification, pending unchanged; expiry still occurs at start. Endpoint rechecks time/state even if a worker is late. User cannot post arbitrary status, reviewer, amount or another userId.

## Professional onboarding and consultations

| Endpoint | Required relationship / permission | Behavior |
| --- | --- | --- |
| `POST /api/professional/applications`, `GET /api/professional/application` | Own verified adult account | Pending application, no verified badge/privilege |
| `GET/PATCH /api/professional/profile` | Own applicant/professional; publication eligibility checked | Editable private view vs public serializer; no self-verification |
| `GET/POST /api/professional/credentials` | Own application + authorized private upload | Issuer/evidence/reverification submission |
| `GET/POST /api/professional/services`, `PATCH .../:id` | Own professional; validated duration/buffers/rates/version | Informational actual prices, no payment collection |
| `GET/PUT /api/professional/availability` | Own professional + version | IANA recurrence/lead/horizon; shared schedule lock |
| `GET/POST /api/professional/time-off`, `DELETE .../:id` | Own professional and target | Valid interval, serialize against confirmations |
| `POST /api/consultations` | Verified adult user; verified/published service; idempotency | PENDING request for serviceId/startAt/displayTimezone/policyVersion |
| `GET /api/me/bookings`, `GET /api/consultations/:id` | Requester owns target or assigned professional/authorized support | Private safe DTO/history |
| `GET /api/professional/requests` | Own professional | Assigned requests only |
| `POST /api/professional/requests/:id/decision` | Assigned current eligible professional + reason/version/idempotency | Confirm/reject/complete/no-show under schedule lock/exclusion constraint |
| `POST /api/consultations/:id/cancel` | Requester/assigned professional per timing + idempotency/version | Guarded state/history, no refund/checkout action |

Server derives professional/end/buffers/rate from service; accepts no authoritative client fields for those values. Pending intervals may overlap; confirmed intervals cannot. A professional cannot learn the identity of a conflicting requester's other appointment. Credential expiry/suspension blocks new requests/confirmation and prompts review of prior commitments.

## Reviews, reports and scoped administration

`POST /api/trials/:id/review` and `POST /api/consultations/:id/review` require the requester's own eligible completed target, one review per target and no owner/professional conflict. `PATCH /api/me/reviews/:id` creates a moderated revision; `POST /api/reviews/:id/replies` requires authorized subject owner/professional and cannot alter source rating. `POST /api/reports` uses typed bounded targets and reporter-selected evidence; `POST /api/trials/:id/issues` and `/api/consultations/:id/issues` require participant eligibility. `GET /api/me/reports/:id` exposes only own report/status. Moderation precedes first-party publication.

| Admin routes | Named permission | Extra conditions |
| --- | --- | --- |
| `GET /api/admin/claims`, `GET /api/admin/claims/:id`, `POST .../:id/decision` | CLAIMS_REVIEW / CLAIMS_DECIDE | Independent reviewer, current MFA/recent auth for decision, reason/version/idempotency |
| `GET /api/admin/credentials`, `GET .../:id`, `POST .../:id/decision` | CREDENTIALS_REVIEW / CREDENTIALS_DECIDE | No self-review; issuer method/expiry, safe evidence access |
| `GET /api/admin/gyms`, `POST .../:id/moderation` | LISTINGS_REVIEW / LISTINGS_MODERATE | Publish/suspend reason/version; audit + immediate eligibility removal |
| `POST /api/admin/professionals/:id/moderation` | PROFESSIONALS_MODERATE | Current verification/publication state; history/notice |
| `GET /api/admin/reviews`, `/reports`, `POST /api/admin/reviews/:id/decision`, `/reports/:id/decision` | MODERATION | Minimum evidence; no fabrication or rating rewrite as author |
| `GET /api/admin/booking-issues`, `POST .../:id/decision` | BOOKING_ISSUES | Targeted participant/minimum state, audited corrective action |
| `GET /api/admin/privacy-requests`, `POST .../:id/action` | PRIVACY_OPERATIONS | Recent MFA, justified retention exception/action and audit |
| `GET /api/admin/audit` | AUDIT_READ | Bounded filters, allowlisted redacted records |
| `POST /api/admin/access-grants` | ACCESS_ADMIN | Recent MFA, independent authorization and reason; no routine sensitive-data grant |

Every protected endpoint combines session/account + permission + target relationship + operation state; owners/credentials/support scopes are not interchangeable. Audit/history/outbox failure rolls back sensitive mutation. No generic SQL/admin impersonation/transcript/payment endpoint exists.

## Implemented foundation and preview endpoints

### M3 synthetic discovery endpoints

Only APP_ENV local/test mounts these endpoints. Production/staging return 404; there are no Google calls, DB writes or automatic fallback from live routes. Headers remain no-store with safe request IDs and the existing rate limiter. Current `/api/gyms/*` live routes remain unimplemented. The finite fixture set has five records; responses are bounded to 20, with no fabricated live count or cursor. Real provider pagination is an M4 contract.

| Implemented endpoint | Input | Result |
| --- | --- | --- |
| `GET /api/demo/gyms` | q ≤120, six-digit PIN if numeric; radius 1/3/5/10/25; sample price any/1500/2500/4000 INR/month; type, repeated amenities/equipment, sample rating/hours/women/goal and sort enums | `{data:DemoGym[],meta:{source:"DEMO",distanceAvailable:false,requestId}}` |
| `GET /api/demo/gyms/compare` | comma-delimited ids, one to three unique demo-prefixed IDs; UI handles empty selection without an API call | `{data:DemoGym[],meta:{source:"DEMO",requestId}}`; fourth/duplicate/invalid ID is 400, unknown ID 404 |
| `GET /api/demo/gyms/:id` | demo-prefixed ID; no query fields | `{data:DemoGym,meta:{source:"DEMO",requestId}}`; unknown ID 404 |

Single and repeated HTTP list values are normalized before Zod validation. Unexpected API fields, including precise user coordinates, are rejected without reflection. DemoGym has source=DEMO and verification=UNVERIFIED; nullable sample prices are integer minor INR units. No coordinates, actual address, real credential, ownership badge, testimonial, booking or partner inventory fields exist. ALL selected amenities/equipment must be known; unknown prices/ratings/hours/women-only status cannot match a positive filter. Missing values sort last. Distance/radius cannot be applied and are explicitly disclosed as unsupported; distance sorting preserves fixture order. Manual city/area/PIN matching is fixture text matching, not geocoding.

Web route loaders read this typed contract via server-only API_ORIGIN; browser navigation/filter refresh uses React Router's same-origin loader transport. Professional examples use separate server-gated static sample data and do not claim working professional API endpoints. [M3 report](M3_REPORT.md) records verification and preview boundaries.

### Preserved M2 health controls

`GET /health/live` checks process only; `GET /health/ready` checks bounded DB dependency readiness; `GET /api/system/status`, canonical `GET /api/health` and compatibility `GET /api/v1/health` exercise the same shared schema/database health slice. No database host/version, secret or marketplace demo record is exposed.

These are the only implemented API endpoints in M2. Liveness returns `{data:{status:"ok"},meta:{requestId}}`. Readiness/status return `{data:{status:"ready",database:"reachable",fixture:"available"|"not-seeded",checkedAt:<UTC>},meta:{requestId}}` after an actual query against system_checks. Missing seed is healthy; absent/unreachable database/schema returns safe 503 DEPENDENCY_UNAVAILABLE. Unexpected query keys return 400; unknown endpoints 404. All responses are no-store, contain a generated UUID request ID and safe headers, and enforce exact configured browser origins. There are no browser mutations/sessions yet; auth/CSRF lifecycle ships in M6.

The typed API client calls `/api/v1/health` per the detailed M2 brief. Web SSR at `/dev/diagnostics` and its same-origin `/resources/system-status` read resource validate public schemas and render recoverable ready/unavailable states. Both web routes require APP_ENV local/test and return 404 in staging/production; the footer link is also hidden there. Production runtime without APP_ENV defaults to production. These web routes are a status transport, not a second domain API; API operational health endpoints remain available for infrastructure checks. Server configuration/credentials do not enter client output. Foundation pages are noindex; marketplace features remain later milestones.

`validateRequest` accepts Zod schemas for params/query/body and writes parsed values to `res.locals.validated`; invalid input becomes a generic 400 without reflection. All current health queries reject unexpected keys. Basic in-memory per-IP rate limiting defaults to RATE_LIMIT_MAX=120 per RATE_LIMIT_WINDOW_MS=60000. It returns the normal error envelope with RATE_LIMITED, HTTP 429, Retry-After and draft-8 RateLimit/RateLimit-Policy headers. Limits apply per process and reset on restart; a distributed store and route-specific abuse budgets are required before multi-instance rollout. Proxy hops are explicitly configured, never inferred from arbitrary forwarded headers.

Each introduced route needs validation, allowed and cross-account/branch-denied tests; auth includes CSRF/origin/session/MFA; discovery checks masks, provider failures/attribution and unknown semantics; approvals use real DB races; public SSR checks private/provider leakage; uploads test quarantine/expired signed access. Playwright covers complete user/provider/admin journeys and failure/mobile states. Shared schemas and generated OpenAPI must agree before completion.
