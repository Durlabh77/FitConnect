# FitConnect API and event contracts

Proposed v1 contract · 13 November 2026. No routes are implemented in P0. Endpoints are introduced only in their approved milestone, not all in M1. See [architecture](../../docs/ARCHITECTURE.md), [database](DATABASE.md), [security](SECURITY.md) and [delivery plan](../../PLANS.md).

## Transport and contract conventions

REST JSON under `/v1`; TLS outside local development. Health probes are unversioned. Browser authenticates with an opaque HttpOnly API-host session cookie, not a localStorage token. Every protected endpoint checks active session/account plus resource scope. Admin operations also check named permission, MFA and recent reauthentication for sensitive decisions. Socket events follow the same policies.

Use shared Zod schemas for params/query/body and separate response DTOs, generated OpenAPI as an implementation deliverable and runtime validation of provider responses. Reject unknown write fields and unsupported filter/sort values. Limit JSON bodies to 256 KiB initially (chat text 4,000 characters, search text 120, review text 5,000); route-specific smaller limits override. Upload bytes bypass JSON through authorized upload intents. Bound arrays/page size and reject malformed IDs, dates, currencies and enums.

Standard success: `{ "data": <DTO>, "meta": { "requestId": "..." } }`. Collection success: `{ "data": [], "page": { "nextCursor": null, "hasMore": false }, "meta": { "requestId": "..." } }`. HTTP 204 has no JSON body. Return `X-Request-Id`; never echo unvalidated user headers into logs.

Keyset pagination defaults to 20 and caps at 50 (message history cap 100). Cursor is opaque/signed, bound to filters, sort, actor scope and expiry, with stable tie-break ID/sequence. Return `400 INVALID_CURSOR` for tampering/mismatched filters, not a fresh first page. No required total count. First-party search and external provider tokens are distinct; external pagination is wrapped with bounded ephemeral state and follows provider reuse/expiry rules. No restricted payload in cursors.

Timestamps are RFC3339 instants with `Z` in responses, separate IANA timezone strings for presentation/recurrence. Accept booking instants with an explicit offset, normalize to UTC and validate against the selected zone/availability. Money is `{ "amountMinor": 149900, "currency": "INR" }` (illustrative shape, not a real price), integer-safe and nonnegative; server owns amounts, durations, fees and snapshot rules. Null means unknown, not zero.

`Idempotency-Key` is mandatory for booking creation/reschedule/cancel, payment order/refund and subscription commands. It is a bounded random opaque value scoped to actor + operation. Same key/payload replays the committed result; same key/different payload returns 409. Concurrent in-progress replays return a documented retriable conflict; no duplicate booking/provider call. Keep operation replay records ≥24 hours and longer-lived provider/domain unique IDs for financial safety. Editable resources expose a version; PATCH uses `If-Match`/version and conflicts return `409 STALE_VERSION`.

Protected responses are `Cache-Control: private, no-store`. External place views/search responses are no-store; only first-party public DTOs may use reviewed public cache policy. No response contains password hashes, session digests, evidence keys, private contact, raw provider payloads, confidential plans or admin notes outside the appropriate serializer.

## Errors and abuse controls

```json
{
  "error": {
    "code": "SLOT_UNAVAILABLE",
    "message": "This time is no longer available. Choose another slot.",
    "requestId": "opaque-request-id",
    "details": [{ "path": "startAt", "code": "conflict" }]
  }
}
```

Details contain safe field paths/codes, never submitted secrets/content, SQL or upstream stack traces. Use 400 invalid input/cursor; 401 absent/expired session; 403 denied action/CSRF; 404 missing or intentionally concealed cross-account resource; 409 collision/version/idempotency/state conflict; 413 too large; 422 a well-shaped but ineligible operation; 429 rate limit with Retry-After; 502 invalid upstream response; 503 temporarily unavailable/dependency failure. Account recovery deliberately returns the same 202 shape for known/unknown email. Public search can return 200 with explicit partial-source warnings when owned results are usable.

Apply route-template rate limits, not arbitrary in-memory limits in a multi-instance release. Proposed budgets in SECURITY are configurable and load-tested. Every unsafe browser mutation checks Origin and session-bound CSRF, including preauth login/register/reset. Explicit exceptions: signed provider webhooks and anonymous read-only search POSTs, which use origin/abuse limits and perform no mutations. Server-to-server public SSR reads need no browser cookie. Do not put exact user coordinates, health answers or chat text in URLs.

## M1 — health and contract slice

| Method / route | Access | Behavior |
| --- | --- | --- |
| `GET /health/live` | Probe/public, tightly limited | Process alive; no DB call; 200 sanitized `{status:"ok"}` |
| `GET /health/ready` | Probe/public, tightly limited | Bounded DB readiness check; 200/503; no host/version/secret details |
| `GET /v1/system/status` | Public local health slice; sanitized in all environments | Reads nonpersonal SystemCheck seed through repository and shared schema; 200 data `{status:"ready", database:"reachable"}` or 503 safe error |

Do not add accounts/gyms/chat endpoints under the guise of foundation setup. Operational smoke fixtures never appear as marketplace content.

## M2 — identity, account and privacy

| Method / route | Authorization and validation | Behavior |
| --- | --- | --- |
| `GET /auth/csrf` | Same-site allowlisted browser; short-lived preauth or active session | Issue session-bound CSRF token; no-store |
| `POST /auth/register` | Anonymous/preauth + CSRF; email/password/adult attestation/notice version | Generic accepted response; USER only; enqueue verification mail |
| `POST /auth/verify-email` | Preauth CSRF; single-use purpose-bound token | Verify atomically; no privilege grant |
| `POST /auth/login` | Preauth CSRF, exact Origin; throttled | Rotate session; admin MFA challenge before privileged access |
| `POST /auth/mfa/verify` | Pending challenged session + CSRF; TOTP/recovery code | Verify/consume replay-safe step and rotate session |
| `POST /auth/mfa/enroll`, `/confirm` | Self + recent password/session; policy requires admin enrollment | Secret shown once over TLS; activate after proof; recovery codes once |
| `POST /auth/recovery/request` | Preauth CSRF; generic response + throttle | Always 202; no existence signal |
| `POST /auth/recovery/complete` | Preauth CSRF; single-use token/new password | Atomic consume; revoke sessions, no auto elevated login |
| `POST /auth/logout` | Session + CSRF | Revoke server session and clear exact cookie; 204 |
| `GET /me`, `PATCH /me` | Self; allowlisted public/account fields | No role/status/verification mass assignment |
| `GET /me/sessions`, `DELETE /me/sessions/:id` | Self; recent reauth for revoke-all | Coarse device info; revoke only self-owned session |
| `GET /me/consents`, `POST /me/consents` | Self; explicit purpose/version/decision | Append consent/withdrawal and revoke affected grants/jobs |
| `POST /me/privacy-requests`, `GET /me/privacy-requests/:id` | Self + recent reauth for export/deletion | Async request/status; no cross-user enumeration |
| `POST /me/privacy-requests/:id/download` | Self, completed valid export, recent reauth | Short-lived private download; no-store; never predictable object key |
| `GET /me/notifications`, `POST /me/notifications/read` | Self; bounded owned notification IDs | Minimal in-app notices; read update idempotent |
| `GET/PATCH /me/notification-preferences` | Self; consent-aware categories | Transactional vs marketing settings distinct |

Privacy workers initially cover M2 data and expand with every later domain. No placeholder deletion/export button that only returns success. Admin bootstrap is a local audited command, not a publicly exposed registration role flag.

## M3 — discovery and saved items

| Method / route | Access | Behavior |
| --- | --- | --- |
| `POST /locations/resolve` | Public read-only, strict rate limit; manual city/area/PIN | Licensed lookup, ambiguous choices and unsupported/empty results; no location permission call |
| `POST /gyms/search` | Public read-only; origin + abuse controls | Owned radius search and optional external adapter results; ephemeral precise coordinates in body |
| `GET /gyms/:slug` | Public approved independently supplied profile | Public DTO, provenance and current first-party bookability summary |
| `POST /external-places/details` | Public read-only; allowlisted provider/id, bounded fields | Live attributed external section; no-store; no claim that provider fields are owned |
| `POST /gyms/compare` | Public read-only; maximum three typed references | Same public facts/source rules; reject >3; never fetch private profile fields |
| `GET /me/favorites` | Self | Paginated separately typed gym/external/professional refs |
| `PUT/DELETE /me/favorites/gyms/:id` | Self, existing visible target | Idempotent; location reference |
| `PUT/DELETE /me/favorites/external-places/:id` | Self, permitted identifier reference | Identifier only, no stored place payload |
| `PUT/DELETE /me/favorites/professionals/:id` | Self, visible target once M5 ships | No private profile leak |

Search input shape (illustrative, not real records):

```json
{
  "location": { "kind": "manualArea", "areaId": "opaque-licensed-area-id" },
  "radiusMeters": 5000,
  "filters": {
    "verifiedPrice": { "minMinor": 0, "maxMinor": 300000, "term": "MONTH" },
    "rating": { "source": "FITCONNECT", "min": 4 },
    "openNow": true,
    "amenityIds": [],
    "equipmentIds": [],
    "womenOnly": "FACILITY",
    "gymTypeIds": []
  },
  "sort": "DISTANCE",
  "cursor": null,
  "limit": 20
}
```

Alternative location kind `coordinates` requires latitude/longitude ranges and is sent only following the user's location action. Validate radius 1–50,000 m; first-party and provider-supported minima may differ and are reported. Rating source must be selected explicitly; no mixed score. Apply ALL selected amenities/equipment by default; state semantics in UI. Price filters match compatible confirmed membership terms; annual equivalents cannot silently match a monthly contract filter.

Search response wraps `owned: {items,page}` and `external: {items,page,coverage}` rather than claiming a single exhaustive cursor/count. Include `warnings`, filter support/missing-field coverage and applied sort per source. Each item carries typed ID, independently supplied display facts or permitted external section, source, fetchedAt, field confirmation timestamps, required attribution, optional source-specific ratings, nullable confirmed membership range and `{trialBookable:false, reason:"NO_CONFIRMED_INVENTORY"}` when appropriate. External-only items never receive invented amenities/prices/trial slots. These shapes become concrete Zod DTOs in M3; they are not permissive arbitrary JSON.

## M4 — claims, managed locations and trials

| Method / route | Required scope | Behavior |
| --- | --- | --- |
| `POST /claims`, `GET /me/claims`, `GET /claims/:id` | Authenticated claimant; detail claimant or claims reviewer | Submit/view claim; no edit privilege granted |
| `POST /claims/:id/withdraw` | Claimant, allowed state | History + evidence retention update |
| `POST /uploads/intents`, `POST /uploads/:id/finalize` | Explicit authorized parent claim/listing scope | Generate quarantined upload intent, verify object/type/scan; no public URL for evidence |
| `POST /uploads/:id/download` | Claimant/reviewer or scoped private-object access | Short-lived signed private download after rechecking parent scope |
| `GET /owner/locations` | Approved active location grants | Authorized branch summaries only |
| `PATCH /owner/locations/:id` | Active MANAGE_CONTENT grant + version | Allowlisted independent listing data/provenance |
| `GET/POST/PATCH/DELETE /owner/locations/:id/staff` | MANAGE_STAFF grant + member/location checks | Scoped staff grants/public staff profile are separate actions; no arbitrary admin role assignment |
| `PUT /owner/locations/:id/hours` | MANAGE_CONTENT grant + version | Weekly, exception/overnight rules validated |
| `PUT /owner/locations/:id/equipment`, `/amenities`, `/facilities` | MANAGE_CONTENT grant + version | Catalog IDs and explicit confirmation; no unknown-to-false conversion |
| `GET/POST /owner/locations/:id/memberships`, `PATCH .../memberships/:membershipId` | MANAGE_PRICES grant; composite target scope | Versioned owner-confirmed terms/prices; archive rather than erase history |
| `GET/POST/PATCH /owner/locations/:id/offers` | MANAGE_PRICES grant and same-location membership | Verified independent offer terms/dates |
| `GET/POST /owner/locations/:id/trial-offerings`, `PATCH .../:offeringId` | MANAGE_TRIALS grant | Package rules, free price until M8 |
| `GET/POST/PATCH /owner/locations/:id/trial-slots` | MANAGE_TRIALS grant; bounded interval + version | Capacity never below allocations; slot cannot be shifted across commitments silently |
| `GET /gyms/:id/trial-slots` | Public eligible partner location | Current real inventory, explanatory empty/unavailable state |
| `POST /bookings/trials` | Verified adult user; slot/rules acknowledged; idempotency | Atomic capacity allocation; 201 REQUESTED or CONFIRMED |
| `GET /owner/locations/:id/trial-bookings` | MANAGE_TRIALS grant | Minimum attendee details, no user plans/chat |
| `POST /owner/locations/:id/trial-bookings/:bookingId/decision` | MANAGE_TRIALS grant + same slot location | Approve/reject/check-in/completion transitions only; no hidden capacity changes |

Required admin slice: `GET /admin/claims` + `GET /admin/claims/:id` require CLAIMS_REVIEW; `POST /admin/claims/:id/decision` requires CLAIMS_DECIDE + MFA/recent auth + independent reviewer; `POST /admin/locations/:id/moderation` requires LISTINGS_MODERATE. All validate allowed transitions, reason/version and append audit. A reviewer does not acquire gym ownership or blanket financial visibility.

Reviews introduced here: `POST /bookings/:id/review` requires own eligible completed booking, no conflicts of interest and one review per booking; `GET /gyms/:id/reviews` is approved public content only; `PATCH /me/reviews/:id` creates a moderated revision; `POST /reviews/:id/replies` requires authorized subject owner/professional and does not alter the original; `POST /reports` is authenticated, typed and bounded. `GET /admin/reviews|reports` and `POST /admin/reviews/:id/decision` require scoped MODERATION permission. Reporter-selected private evidence is separately consented.

## M5 — professionals, schedules and booking

| Method / route | Required scope | Behavior |
| --- | --- | --- |
| `GET /professionals`, `GET /professionals/:slug` | Public verified/published DTO | Supported filters/pagination, accurate credentials/rates/languages/formats |
| `POST /professional/applications`, `GET /professional/application` | Self | Start pending onboarding; no verified role grant |
| `GET/PATCH /professional/profile` | Own professional account; publish gated on verification | Private editable vs public serializer split |
| `POST /professional/credentials` | Own application + private evidence access | New credential/reverification request |
| `GET/POST /professional/services`, `PATCH /professional/services/:id` | Owning professional | Duration/buffers/prices/rules; paid booking disabled before M8 |
| `GET/PUT /professional/schedule` | Own professional + version | Transactional schedule changes, valid IANA/local rules |
| `GET/POST/DELETE /professional/time-off` | Own professional | Serializes with bookings; rejects unsafe conflict |
| `GET /professionals/:id/availability` | Public for bookable verified professional; bounded date range/service | Advisory UTC slots + presentation timezone; no client identities |
| `POST /bookings/professionals` | Verified adult user, current published service/rules; idempotency | Free confirmation or M8 paid hold; transaction/exclusion protected |
| `GET /me/bookings`, `GET /bookings/:id` | Customer owns booking; assigned professional or scoped trial manager/admin for detail | Role-specific redacted DTO, not universal full booking serialization |
| `GET /professional/bookings` | Own professional | Assigned appointments only |
| `POST /bookings/:id/cancel` | Authorized participant/manager per policy; idempotency | Reason, cutoff/policy snapshot, status + refund intent if applicable |
| `POST /bookings/:id/reschedule` | Authorized customer/professional with rule consent; idempotency | Atomic new allocation/release; preserve history |
| `POST /professional/bookings/:id/status` | Assigned professional | Bounded start/complete/no-show transition, not arbitrary status patch |
| `GET /bookings/:id/history` | Same authorized booking participant/admin policy | Safe status history, private admin notes excluded |
| `POST /bookings/:id/disputes`, `GET /disputes/:id` | Participant; assigned scoped dispute admin | Submit/track own case; evidence opt-in |

`GET /admin/professional-applications`, `GET /admin/credentials/:id` require CREDENTIALS_REVIEW; `POST /admin/credentials/:id/decision` requires CREDENTIALS_DECIDE + MFA/recent auth and no self-review. `POST /admin/professionals/:id/moderation` requires PROFESSIONALS_MODERATE; `POST /admin/disputes/:id/decision` requires DISPUTES_RESOLVE. Each has state/reason/version validation and audit. Public `GET /professionals/:id/reviews` uses the same genuine-review model as trials.

Professional booking body: `serviceId`, `startAt`, `displayTimezone`, accepted `policyVersion`; optional nonconfidential preference code. Do not accept client `userId`, `professionalId`, end timestamp, price or status as authoritative. Service lookup establishes professional/duration/buffers. Return booking ID/status/UTC start/end/timezones/accepted price snapshot/hold expiry/next action. `409 SLOT_UNAVAILABLE` never reveals the other customer's identity.

## M6 — chat and notifications

REST: `GET /me/conversations`; `POST /bookings/:id/conversation` (eligible booking participant, idempotent pair creation); `GET /conversations/:id/messages?beforeSequence=...`; `POST /conversations/:id/messages`; `POST /conversations/:id/read`; `POST /conversations/:id/block`; `POST /conversations/:id/report`. Every route checks session, participant identity and current read/send grant. HTTP send is a supported recovery transport using the exact same service and client message ID as sockets. Block immediately disables sends and triggers revocation fanout. Report requires selected explicit evidence; it does not grant browsing of the transcript.

Socket namespace `/consultations`, endpoint on persistent API origin. Handshake requires valid API-host session, allowed Origin and short-lived CSRF/session proof supplied in the Socket.IO auth payload (never URL). Server derives identity, never trusts a claimed `userId`. Reject invalid/expired sessions and recheck on each event. Per-user/per-conversation byte/event limits apply.

| Client event | Validated payload | Policy / acknowledgement |
| --- | --- | --- |
| `conversation:join` | conversationId, lastSeenSequence? | Read grant; join server-selected room after membership check |
| `message:send` | conversationId, clientMessageId, text | Active send grant; persist+sequence+outbox then ack stored message ID/sequence/time; replay returns same |
| `conversation:read` | conversationId, upToSequence | Read grant; validate existing sequence; monotonic update; ack current own cursor |
| `conversation:leave` | conversationId | Remove only caller's membership; do not reveal other rooms |

Server events: `message:created` (safe authorized message DTO), `conversation:read` (participant cursor), `notification:created` (safe reference), `access:revoked` and `error`. Ack envelope is `{ok:true,data}` or `{ok:false,error:{code,message,requestId}}`. Rooms are transport optimizations, never authorization; an already joined socket with a revoked grant must fail subsequent reads/sends. On reconnect, fetch persisted history from the last contiguous sequence and deduplicate. Do not promise exactly-once network delivery or public presence tracking.

## M7 — profiles and plans

| Method / route | Scope | Behavior |
| --- | --- | --- |
| `GET/PUT /me/nutrition-profile` | Self, active explicit consent/adult eligibility | Versioned encrypted questionnaire; sensitive values excluded from logs |
| `POST /me/meal-plans/generate`, `/me/workout-plans/generate` | Self, active purpose consent; provider/safety eligibility | Deterministic reviewed templates with validated source-backed estimates or explicit unknowns |
| `GET /me/meal-plans`, `GET /me/meal-plans/:id` | Self | Current/version history, source/estimate state; no global plan enumeration |
| `POST /me/meal-plans/:id/versions` | Self + version | Editable ingredients/portions; server validates allergies and recalculates; new unreviewed version |
| `GET/POST /me/workout-plans`, `GET /me/workout-plans/:id` | Self + consent | Level/rest/equipment-aware templates and editable validated versions |
| `POST /me/plans/:id/shares`, `DELETE /me/plan-shares/:id` | Plan owner, explicit professional/scopes/expiry | Create/revoke minimum grant, never blanket client access |
| `POST /me/meal-plans/:id/review-requests` | Owner + active share + immutable version | Request qualified dietitian review |
| `GET /professional/review-requests`, `GET /professional/shared-plans/:id` | Assigned verified professional + active scope | Minimum shared profile/plan fields only |
| `POST /professional/review-requests/:id/decision` | Assigned currently qualified dietitian + active share | Version-bound review/revision/approval, immutable decision |

Generation returns plan origin, generator/template version, per-ingredient source IDs, dataset version, quantities/raw-cooked basis, estimate coverage and safety notices. Missing nutrient values remain null and totals carry INCOMPLETE, rather than silently dropping ingredients. No route accepts a clinical diagnosis or promises medical treatment. Consent withdrawal/revocation takes effect on subsequent requests and queued jobs.

## M8 — sandbox payments and subscriptions

| Method / route | Scope | Behavior |
| --- | --- | --- |
| `POST /payments/orders` | Own eligible HELD booking; idempotency; provider flag enabled | Server-priced provider order; no arbitrary amount/payee from browser |
| `POST /payments/checkout-result` | Own order, validated provider response | Advisory receipt; verify/reconcile server-side, do not trust success flag |
| `GET /me/payments`, `GET /payments/:id` | Payer or scoped finance admin | Own safe payment/refund/fee DTO; no raw processor secrets |
| `POST /bookings/:id/refund-requests` | Own booking/cancellation policy | Request refund/review; not permission to arbitrarily issue money |
| `POST /subscriptions`, `POST /subscriptions/:id/cancel` | Own subscriber or authorized organization billing grant; idempotency | Hosted checkout, recurring consent, cancel-at-period-end/clear paid-through date |
| `GET /me/subscriptions` | Self; org views require billing grant | Verified status/entitlements, no client-forged premium flag |
| `POST /webhooks/razorpay` | Provider HMAC on exact raw body, bounded size; no cookie/CSRF | Verify, durable unique event inbox, 2xx only after accepted persistence; idempotent async processing |
| `POST /admin/refunds`, `POST /admin/payment-exceptions/:id/resolve` | FINANCE_WRITE + MFA/recent auth + reason; idempotency | Controlled refund/reconciliation action + audit; live execution separately gated |
| `GET /owner/billing`, `GET /professional/earnings` | Authorized org billing / own professional | Safe earned/fee/refund/payable summaries, not raw user health or card details |

Signature uses provider-prescribed HMAC verification and constant-time comparison; key rotation supports previously issued events according to provider guidance. Use provider event identity plus transaction/order uniqueness and monotonic state rules; duplicate/out-of-order events do not regress paid/fulfilled state. Reconciliation consults provider API for stale orders/refunds, with rate limits and auditable exceptions. Capture after booking expiry routes to refund/review. User/API idempotency does not replace webhook deduplication or ledger balance constraints. No endpoint enables live mode for an ordinary admin UI click without the separately approved deployment/configuration process.

## M9 — expanded administration and reporting

Unify previously introduced queues without removing their policies. Add `GET /admin/bookings` (BOOKINGS_READ), `GET /admin/payment-exceptions|reconciliation-runs` (FINANCE_READ), `GET /admin/audit` (AUDIT_READ), `GET /admin/privacy-requests` and `POST /admin/privacy-requests/:id/action` (PRIVACY_OPERATIONS + recent MFA), `GET /admin/analytics` (ANALYTICS_READ, aggregate bounded dates/dimensions), and report-resolution routes (MODERATION with reason/audit). Role/permission grant changes require ACCESS_ADMIN + independent approval/recent MFA and cannot grant routine transcript access. Sensitive evidence download rechecks parent permission and creates a safe audit event.

No generic SQL/query endpoint, unrestricted object download, arbitrary user impersonation or admin conversation-history route. Export endpoints remain subject-scoped or specifically reviewed operational exports with minimization, expiry and audit. New analytics dimensions need privacy review rather than exposing user-level health/location tables.

## Verification contract

Every new route needs schema validation and both allowed/denied relationship tests; public routes need publication/provenance/missing-data tests. Auth needs cookie/CSRF/origin/throttle/session lifecycle tests. Scheduling uses real PostgreSQL races and direct constraint violations. Chat uses actual Socket.IO clients including revoked live sessions and duplicate send/reconnect. Payment tests cover raw signature bytes, tamper/duplicate/reorder, timeout, late capture and balancing. Playwright covers the milestone's complete user journey plus failure and mobile states. API docs/OpenAPI and shared runtime schemas must agree before declaring a milestone complete.
