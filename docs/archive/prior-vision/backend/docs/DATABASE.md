# FitConnect logical database design

Proposed relational design · 13 November 2026. Backend schema and migrations will live under `backend/prisma`. Tables are introduced by the milestone owning their behavior; this is not an instruction to create the entire schema in M1. Prisma schema and executable migrations do not exist yet.

## Conventions and invariants

- PostgreSQL 17 + supported PostGIS 3.x and `btree_gist` are the default. UUID primary keys, snake_case SQL names, explicit Prisma mappings, `created_at`/`updated_at` as `timestamptz`. Opaque UUIDs are identifiers, not access controls.
- All absolute booking/payment/audit times are UTC instants. Recurring local schedules carry an IANA timezone and local weekday/time/date. Never store a recurring India schedule as a fixed offset. A booking retains the timezone and policy version used at creation.
- Monetary fields are BIGINT integer minor units + ISO currency (`INR` initially). Validate nonnegative/range limits except signed ledger deltas; JSON DTOs use safe integer numbers only after explicit range checks. Never implicitly serialize JavaScript BigInt or calculate money with floats. Nutrients/quantities use explicit decimal units/precision, independently of money.
- FKs use RESTRICT for history/financial records; owned disposable child data may CASCADE through a reviewed deletion worker. No blanket cascade from user to audit/transactions. Operational rows can reference a pseudonymized subject after account erasure where retention is required.
- Index FKs used in joins and stable pagination. Composite constraints enforce tenant/location/service ownership. Unique constraints protect email, memberships, allocations, idempotency and provider event identity. Partial indexes restrict active records where useful.
- Logical catalogs/relationships are normalized. Bounded encrypted questionnaire answers, immutable booking snapshots and structured provider event metadata are intentional value-object exceptions; JSON is not a substitute for relational gym equipment, memberships or bookings.
- Soft deletion is not privacy erasure. Public availability uses explicit state; actual personal-data purge/anonymization is scheduled and auditable. Keep moderation history separate from public content.
- Common `version` optimistic-lock counters protect editable records. History/audit/ledger records are append-only with corrective events. Policies are versioned and accepted snapshots remain immutable.

```mermaid
erDiagram
  USER ||--o{ BOOKING : makes
  USER ||--o{ GYM_ACCESS_GRANT : receives
  GYM ||--|{ GYM_LOCATION : contains
  GYM_LOCATION ||--o{ TRIAL_SLOT : offers
  TRIAL_SLOT ||--o{ BOOKING : allocates
  PROFESSIONAL ||--o{ PROFESSIONAL_SERVICE : offers
  PROFESSIONAL ||--o{ BOOKING : attends
  PROFESSIONAL_SERVICE ||--o{ BOOKING : booked_as
  BOOKING ||--o{ CONVERSATION_GRANT : enables
  CONVERSATION ||--|{ CONVERSATION_PARTICIPANT : contains
  CONVERSATION ||--o{ MESSAGE : stores
  USER ||--o{ PLAN_SHARE_GRANT : authorizes
  USER ||--o{ MEAL_PLAN : owns
  PAYMENT_ORDER ||--o{ PAYMENT_TRANSACTION : records
```

## Identity, consent and ownership

| Table | Principal columns and relationships | Constraints / indexes / privacy |
| --- | --- | --- |
| `User` | id, normalized_email, password_hash, display_name, public_handle?, status, email_verified_at, adult_attested_at, locale | Unique normalized_email; status index; email private; normalize case with a documented policy, not provider-specific alias rewriting |
| `UserRole` | user_id, role, granted_by?, granted_at, revoked_at | One active assignment per user/role; self-registration grants USER only; privileged grants audited |
| `AdminPermission` | user_id, permission, granted_by, granted_at, revoked_at | Active unique user/permission; no generic chat permission |
| `Session` | id, user_id?, token_digest, csrf_digest, anonymous flag, idle_expires_at, absolute_expires_at, revoked_at, mfa_verified_at, coarse device info | Unique digest; user/active + expiry indexes; nullable user only for short-lived preauth session; raw bearer never stored |
| `AuthToken` | id, user_id, purpose, digest, expires_at, consumed_at | Unique digest; expiry index; single-use transaction; verify/reset/invite purposes distinct |
| `MfaCredential` | user_id, encrypted_totp_secret, enrolled_at, last_used_step | Unique active user; encrypted secret and replay protection; hashed single-use recovery codes in separate child rows |
| `NoticeVersion` | id, purpose, version, locale, content_hash, published_at | Unique purpose/version/locale; immutable notice reference |
| `ConsentEvent` | user_id, notice_version_id, purpose, decision, occurred_at, minimal evidence | Append-only; user/purpose/time index; no precise IP/location by default |
| `PrivacyRequest` | user_id, kind (access/export/correction/deletion/nomination/grievance), status, submitted_at, verified_at, completed_at, artifact_id?, expires_at | User/status indexes; export objects private and short-lived; minimal status retained after purge |
| `Organization` | id, legal_name, business_reference_ciphertext?, status | Business evidence separate from public brand; sensitive identifiers minimized |
| `OrganizationMember` | organization_id, user_id, role, status | Unique organization/user; membership alone does not grant every location |
| `GymAccessGrant` | organization_id, user_id, gym_location_id, permission, granted_by, active interval | Composite membership FK and location-owner FK; active unique member/location/permission; prevents cross-organization grants |

`SystemCheck` (id, unique key, value, updated_at) is the only M1 operational fixture table besides minimal identity foundations. It stores no marketplace or personal data. M2 adds sessions, consent and related account tables.

## Gym catalog and source boundaries

| Table | Principal columns and relationships | Constraints / indexes / privacy |
| --- | --- | --- |
| `Gym` | id, organization_id?, brand_name, unique slug, description, status, published_at | One brand, many locations; publication index; text comes from independent owner/admin input |
| `GymLocation` | id, gym_id, organization_id?, unique slug, name, address fields, city_id, area, pin, public_business_phone?, geography point, timezone, status, verified_at | Composite FK ensures gym/location organization agreement; CHECK valid PIN/coordinates; GiST point; city/status; unique id/organization for scoped grants |
| `City` | id, name, state_code, country_code, canonical_slug | Licensed/independently maintained catalog; unique country/state/slug |
| `PostalArea` | id, pin, area, city_id, independently licensed centroid?, dataset_version | Six-digit PIN, not unique by itself because PIN can cover multiple areas; unique pin/area/city |
| `ExternalPlaceReference` | id, provider, provider_place_id, created_at, identifier_checked_at | Unique provider/place ID; no name/address/rating/photo/review payload columns |
| `GymLocationExternalLink` | location_id, external_reference_id, reviewed_by, reviewed_at | Unique location/provider and reference association per policy; linking does not transfer content rights |
| `ListingFieldProvenance` | location_id, field_key, source_kind, submitting_user?, confirmed_at, expires_at?, evidence_reference? | Unique current location/field; source_kind OWNER/ADMIN/INDEPENDENT_LICENSED; timestamps describe field verification, not all fields at once |
| `OwnerClaim` | id, claimant_user_id, external_reference_id? or gym_location_id?, organization_id?, status, submitted_at, reviewer_id?, decision_at, reason_code | CHECK exactly one target; one active claim per claimant/target using partial unique indexes; reviewer != claimant; target/status queue indexes |
| `ClaimEvidence` | claim_id, private_media_id, evidence_type, checked_at, method, retention_until | Private FK; no public serialization; document identifiers minimized |
| `ClaimHistory` | claim_id, from_status, to_status, actor_id, reason, occurred_at | Append-only claim/time index; approval also creates grants and audit atomically |
| `GymType` / `GymLocationType` | type catalog; location/type join | Unique type code; unique location/type |
| `Amenity` / `GymAmenity` | amenity catalog; location_id/amenity_id, independently_confirmed_at | Composite unique join; UNKNOWN differs from confirmed absence |
| `Equipment` / `GymEquipment` | equipment catalog; location/equipment, quantity?, notes, confirmed_at | Composite unique; quantity null if unknown; nonnegative integer if supplied |
| `Facility` / `GymFacility` | facility catalog; location/facility, accessibility details, confirmed_at | Composite unique; structured accessibility fields without unsupported accessibility claims |
| `GymService` | id, location_id, service_type, name, description, delivery format, eligibility | Location/status index; classes/PT etc. are not professional calendar bookings unless explicitly linked |
| `GymHours` | location_id, weekday, local_start, local_end, end_day_offset | CHECK weekday/time/overnight bounds; allow multiple daily intervals |
| `GymHoursException` | location_id, local_date, closed, local intervals | Unique location/date; exception replaces weekly hours for that date |
| `WomenOnlyPolicy` | location_id, scope, local schedule?, verified_at | Whole-facility status distinct from limited-hours/service policy |
| `GymStaffProfile` | id, location_id, user_id?, public_name, public_role, bio, media_id?, publish_consent_at | Staff publishing requires consent; no private contact fields in public DTO |
| `Membership` | id, location_id, name, duration_count/unit, amount_minor, currency, joining_fee_minor?, tax_mode, inclusions, valid_from/to, owner_confirmed_at, status | Currency/amount/date checks; location/status/price indexes; price history versions, null means not supplied |
| `MembershipFeature` | membership_id, feature_id, entitlement/count | Normalized inclusion join; no fake premium labels |
| `Offer` | id, location_id, membership_id?, title, terms, validity, approved_by, status | Offer/membership location composite FK; dates and supported discount rules checked; no unverifiable discount baseline |
| `MediaObject` | id, uploader_id, owner scope, private object_key, MIME, size, checksum, scan_status, storage_state, rights_reference, retention_until | Opaque key, not signed URL; quarantine state; private originals; bounded MIME/size |
| `MediaDerivative` / `GymPhoto` | source media + sanitized derivative; location/photo association/order/caption | Only scanned approved derivatives can be public; no Google photo copy/ingest by default |

External response DTOs are assembled transiently by the provider adapter and carry attribution/fetched time. They are not persisted by these tables. A standalone external reference may be favorited or claimed without creating a fake owned gym. SQL geographic queries use only independently licensed/owned coordinates; provider results follow provider search/display rules. Provider-restricted payloads must also stay out of backup, caches, logs and event jobs.

## Professionals, credentials and availability

| Table | Principal columns and relationships | Constraints / indexes / privacy |
| --- | --- | --- |
| `Professional` | id, unique user_id, unique slug, type TRAINER/DIETITIAN, bio, experience_years, verification_status, publication_status, default_timezone | Experience nonnegative; type/status directory index; reviewed type changes require new verification |
| `Specialty` / `ProfessionalSpecialty` | public specialty catalog and professional/specialty join | Composite unique join; unsupported medical specialties not publishable |
| `Language` / `ProfessionalLanguage` | language code catalog and join | Unique language code and join |
| `ProfessionalCredential` | id, professional_id, issuer, credential_type, public_title, private_evidence_id, encrypted_reference?, issue/expiry dates, status | Professional/status/expiry indexes; evidence private; null expiry explicitly allowed |
| `CredentialReview` | credential_id, reviewer_id, method, checked_at, decision, reason, recheck_due_at | Immutable decision events; no self-review; approval expiry can remove booking eligibility |
| `ProfessionalService` | id, professional_id, title, duration_minutes, buffer_before/after, amount_minor, currency, format, public_location_id?, cancellation_policy_version, status | Unique id/professional for booking composite FK; positive duration, nonnegative buffers/price; never expose home address by default |
| `ProfessionalSchedule` | professional_id, timezone, lead_minutes, horizon_days, version | Unique professional; shared row lock for schedule/booking/time-off writes |
| `AvailabilityRule` | id, professional_id, weekday, local_start/end, effective local dates, service_id? | Service/professional composite FK; check times/dates; bounded expansion; rejects incompatible overlaps |
| `TimeOff` | id, professional_id, start_at/end_at, reason_ciphertext? | CHECK end > start; professional/time index; same schedule lock as booking writes |
| `CancellationPolicyVersion` | id, immutable version, public terms, cutoffs/fee rules, published_at | Structured rules validated; copied into booking snapshot; no later retroactive change |

Directory ratings are derived exclusively from approved genuine first-party reviews. External gym ratings are a different metric and never aggregated into a professional's rating. Aggregates are rebuildable views/materialized summaries, not user-editable columns.

## Trial inventory and booking aggregate

| Table | Principal columns and relationships | Constraints / indexes |
| --- | --- | --- |
| `TrialOffering` | id, location_id, title, duration, amount_minor/currency, confirmation_mode, rules_version, active dates, status | Unique id/location for slot FK; free-only until M8; location/status index |
| `TrialSlot` | id, offering_id, location_id, start_at/end_at, timezone, capacity, allocated_count, version | Composite offering/location FK; CHECK capacity > 0 and 0 ≤ allocated_count ≤ capacity; unique offering/start; time index |
| `Booking` | id, user_id, kind TRIAL/PROFESSIONAL, trial_slot_id?, professional_id?, service_id?, start_at/end_at, blocked_start/end?, display_timezone, status, hold_expires_at?, price/rule snapshots, currency, version | CHECK trial target XOR professional/service target; service/professional composite FK; end > start and blocked interval encloses service interval; user/start and resource/status/time indexes |
| `BookingStatusHistory` | booking_id, from_status, to_status, actor_id/system capability, reason_code, at, idempotency_key? | Append-only; booking/time; transition unique event key |
| `IdempotencyRecord` | actor scope, operation, key, request_hash, response_resource_id, status, expires_at | Unique scope/operation/key; conflicting payload rejected; expiry index; no raw private body |
| `Dispute` / `DisputeEvent` | booking_id, opener_id, category, encrypted account, status; immutable actor/decision/evidence events | Participant/admin scoped; booking/status queue; evidence consent recorded; financial disposition distinct |

Initial lifecycle: TRIAL `REQUESTED → CONFIRMED → IN_PROGRESS → COMPLETED`, or `REJECTED/CANCELED/NO_SHOW`; PROFESSIONAL free `CONFIRMED → IN_PROGRESS → COMPLETED`, or `CANCELED/NO_SHOW`; paid adds `HELD → CONFIRMED/EXPIRED/CANCELED`. REQUESTED and HELD reserve trial capacity. HELD, CONFIRMED, IN_PROGRESS and COMPLETED block professional intervals; NO_SHOW retains the historical interval as a terminal occupied commitment. Rejected/canceled/expired records remain history without active future allocation. Completed/no-show trial allocations may remain consumed historically; future capacity is never reused by rewriting history.

Professional exclusion design (illustrative SQL, not an applied migration):

```sql
EXCLUDE USING gist (
  professional_id WITH =,
  tstzrange(blocked_start_at, blocked_end_at, '[)') WITH &&
)
WHERE (
  kind = 'PROFESSIONAL'
  AND status IN ('HELD', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW')
);
```

`btree_gist` supports UUID equality with the range. Half-open intervals allow adjacent nonbuffered appointments. Use stable stored states in the predicate, never a time-dependent `now()` expression. Exclusion violation maps to `409 SLOT_UNAVAILABLE`; constraint creation and behavior must be tested on real PostgreSQL. The [PostgreSQL range documentation](https://www.postgresql.org/docs/current/rangetypes.html) describes the primitive.

Booking transaction protocols:

1. Professional: validate user and verified professional/service; lock schedule; recheck availability, time off, buffers, lead time and state; expire any stale holds atomically under lock; insert booking + history + outbox + idempotency result; let exclusion constraint enforce last-line collision safety. Return success after commit. Time-off and schedule changes take the same lock and reject conflicting confirmed commitments or require an explicit cancel workflow.
2. Trial: lock slot; recheck listing/offer, booking cutoff and capacity; increment allocated_count conditionally and insert allocation/history/outbox/idempotency in one transaction. Partial unique active user/slot constraint prevents accidental duplicate active trials. Request approval changes status without incrementing again. Reject/cancel/expire decrements exactly once via guarded state transition. Periodic reconciliation detects counter drift; it does not replace locking.
3. Reschedule: lock all resources in stable ID order; reserve new inventory and release old inventory atomically; preserve change history and accepted rules. Canceling one booking and hoping the replacement succeeds is insufficient.
4. Payment: DB commit creates hold/order intent; provider API runs outside the DB transaction; retry using stable provider idempotency keys. Verified capture locks booking/payment and either confirms current hold or creates refund/exception workflow. Never reassign a slot from a later valid booking.

## Reviews, favorites and moderation

| Table | Principal columns and relationships | Constraints / privacy |
| --- | --- | --- |
| `GymFavorite` | user_id, gym_location_id | Composite PK; user scope |
| `ExternalPlaceFavorite` | user_id, external_reference_id | Composite PK; identifier only, details refreshed legally |
| `ProfessionalFavorite` | user_id, professional_id | Composite PK; user scope |
| `Review` | id, author_id, unique booking_id, target location or professional, rating, body, status, published_at | Rating 1–5; target XOR check and booking-target validation; only own eligible completed booking; no self-review by professional/authorized owner |
| `ReviewRevision` / `ReviewReply` | review, author/moderator, text, timestamps | Revision history retained per policy; owner replies cannot overwrite reviewer content |
| `Report` | reporter_id, target type + exactly one typed target FK, category, encrypted detail, status | CHECK target XOR; no unconstrained polymorphic string IDs; reporter/target indexes |
| `ReportEvidence` | report_id, media/message_excerpt_ciphertext?, explicit_share_consent_event_id | Only reporter-authorized excerpt; no background transcript copy |
| `ModerationAction` | target/report_id, actor_id, reason, action, created_at | Append-only; audited; scoped visibility |

Use explicit nullable typed FKs + exactly-one-target checks for the small bounded report target set, or dedicated association tables if it grows. Avoid a generic `target_id` that loses referential integrity. Public rating counts include only published eligible reviews and update transactionally or through idempotent aggregate refresh.

## Conversations and notifications

| Table | Principal columns and relationships | Constraints / privacy |
| --- | --- | --- |
| `Conversation` | id, customer_user_id, professional_id, next_sequence, status | Unique customer/professional pair; explicit one-to-one type; no public listing |
| `ConversationParticipant` | conversation_id, user_id, role, joined_at, blocked_at?, last_read_sequence | Composite PK; exactly two approved identities enforced by creation service + unique conversation/role; read cursor nonnegative/monotonic |
| `ConversationGrant` | conversation_id, booking_id, send_from/until, revoked_at, reason | Unique conversation/booking; booking participants must match; sends require a current grant, history requires retained participant access |
| `Message` | id, conversation_id, sequence, sender_id, client_message_id, body_ciphertext, key_version, created_at, deleted_at? | FK conversation/sender → participant composite key; unique conversation/sequence and conversation/sender/client_message_id; conversation/sequence keyset index |
| `Notification` | id, user_id, type, safe template/reference, read_at, deduplication_key | Unique user/dedupe key; user/read/time index; no health/chat preview content |
| `NotificationPreference` | user_id, category, channel, consent_event_id?, enabled | Unique user/category/channel; separate marketing and transactional purposes |
| `OutboxEvent` | id, type, resource_id, minimal payload, available_at, status, attempts, lease_until, published_at | Available/status index; unique event/destination delivery rows; no plaintext sensitive payloads |
| `JobRun` | job type/key, schedule, attempt, state, safe error_code | Unique job/key where needed; expiry/dead-letter monitoring |

Allocate a sequence by locking the conversation row, insert encrypted body and advance counter in one transaction. Persist then acknowledge. Read receipt updates use `GREATEST(old, validated_sequence)` and ensure the sequence belongs to the conversation; unread counts exclude own messages. Removing a participant does not silently disclose historical membership to outsiders. Redaction/purge preserves minimal ordering/tombstones when necessary without retaining content indefinitely.

## Nutrition, workouts and professional review

| Table | Principal columns and relationships | Constraints / privacy |
| --- | --- | --- |
| `NutritionProfile` | id, unique user_id, consent_event_id, questionnaire_version, answers_ciphertext, key_version, updated_at | Purpose/consent must be active at processing time; bounded encrypted value object avoids plaintext allergy/preference lists |
| `FoodDataset` | id, provider, version, license_reference, attribution, imported_at, permitted_use_status | Unique provider/version; only approved reuse datasets active |
| `FoodItem` | id, dataset_id, provider_food_id, name, raw/cooked basis, edible basis | Unique dataset/provider ID; taxonomy/cultural mappings reviewed separately |
| `NutrientDefinition` / `FoodNutrient` | nutrient code/unit catalog; food/nutrient, decimal value, basis_grams, source certainty | Unique food/nutrient/basis; null/absent is unknown, never zero by default |
| `IngredientMapping` | recipe_ingredient_id, food_item_id, reviewer_id, mapping_version, confidence | Explicit equivalence basis; not automatic fuzzy-name nutrient assignment |
| `Recipe` / `RecipeIngredient` | public reviewed recipe, yield/servings/method; ingredient quantity/unit, food mapping?, allergen flags | Numeric quantities >0; raw/cooked yield explicit; approved source/rights |
| `MealPlan` | id, user_id, current_version_id, status | User scoped; cannot point to another plan's version |
| `MealPlanVersion` | plan_id, version, origin AUTOMATED/USER/PROFESSIONAL, generator_version, encrypted notes, estimate_state | Unique plan/version; immutable once submitted/reviewed; no blanket approved flag on parent |
| `MealPlanDay` / `MealPlanMeal` / `MealPlanIngredient` | version/day index; meal/slot; food/recipe source, grams, yield snapshot, nutrient estimate snapshot | FK hierarchy, unique ordering; numbers trace to data IDs/version; incomplete total state preserved |
| `WorkoutPlan` / `WorkoutPlanVersion` | user, level, current version; immutable origin/template version/rest policy | User scoped; no diagnosis fields |
| `Exercise` / `WorkoutSession` / `WorkoutExercise` | reviewed exercise catalog; version/day/rest indicator; sets/reps/duration/rest with bounded targets | Positive safe bounds and rest days validated; contraindication notices general |
| `PlanShareGrant` | user_id, professional_id, meal/workout plan target, scopes, consent_event_id, expires_at, revoked_at | Exactly-one target; verify owner and active professional relationship; no access from booking alone |
| `PlanReviewRequest` / `PlanReview` | immutable plan-version target, assigned professional, status; recommendation/decision_ciphertext, reviewer_credential_snapshot, reviewed_at | Dietitian verification required for meal approval; unique final decision per assignment/version; share rechecked on every read/write |

Personal plan content may reveal health/preferences even when ingredient catalogs are public; all user-plan associations are private. Encrypt narratives and questionnaire/message values at application level; database/backups also encrypt at rest. Separate keys/serializers restrict decrypt operations. Nutrition totals are calculated on source-aware inputs, not typed by an untrusted client. Export includes user data and source references without exporting restricted provider datasets.

## Payments, subscriptions and accounting

| Table | Principal columns and relationships | Constraints / accounting rules |
| --- | --- | --- |
| `PaymentOrder` | id, user_id, booking_id? or subscription_intent_id?, provider, provider_order_id?, amount_minor, currency, snapshot, status | Target XOR; unique provider/order; amount immutable; booking/creation operation idempotent |
| `PaymentTransaction` | id, order_id, provider_payment_id, kind/status, amount/currency, occurred_at | Unique provider payment/event identity; immutable money facts |
| `WebhookInbox` | provider, event_id, verified_payload_hash, minimal necessary encrypted event, received_at, status, attempts | Unique provider/event; raw signature verified before trust/storage; TTL/allowlisted retention, not indefinite raw payload logging |
| `Refund` / `RefundEvent` | transaction_id, amount_minor, reason, provider_refund_id, idempotency_key, state; append-only events | Unique provider refund/key; locked sum cannot exceed refundable amount; failed refund ≠ completed cancellation |
| `ProductPlan` / `PriceVersion` | plan kind USER_PREMIUM/GYM_PARTNER, entitlements; immutable amount/currency/billing interval | No retroactive price change; clear tax/fee metadata |
| `Subscription` / `SubscriptionEvent` | subscriber user XOR organization, plan/price, provider ref, status, current_period, cancel_at_period_end | Unique provider/subscription; subscriber FK checks; server-verified renewal only |
| `Entitlement` | subscriber, source subscription/payment, feature, valid_from/to | Unique source/feature/period; expire independently from UI flags |
| `LedgerAccount` | id, account kind, owner scope, currency | Unique owner/type/currency; platform fee, provider clearing, professional payable, tax/refund accounts distinct |
| `LedgerEntry` / `LedgerPosting` | unique business event/ref; entry/account, signed amount_minor/currency | Append-only balanced entry; deferred DB constraint trigger ensures postings sum zero per currency at commit; retries cannot post twice |
| `Payout` / `PayoutAllocation` | payee reference, provider transfer id, amount/status; earned payable allocations | Unique provider transfer; allocated ≤ eligible payable; no unapproved automatic disbursement |
| `ReconciliationRun` / `ReconciliationException` | period/provider/checkpoint, safe totals; mismatched IDs/status, resolution | Run/event indexes, auditable resolution; no raw bank/card details |
| `FeaturedPlacement` | organization/location, paid source, start/end, display_label | Sponsored label mandatory; unrelated to organic review score |

Provider-specific private payee references are used instead of raw account/card credentials. Separate collection, provider fee, platform fee, tax, payable, refund and payout facts. Financial records have legally reviewed retention and pseudonymized subjects when appropriate; deletion cannot silently remove ledger entries.

## Audit, analytics and privacy jobs

`AuditLog`: actor user/system identity, scoped permission, action, typed resource reference, timestamp, request ID, reason, allowlisted redacted before/after summary and tamper-evident storage reference where deployed. Index actor/time and target/time. Append-only application credentials cannot update/delete audit rows; no copied credential documents, chat content or questionnaire answers.

`AnalyticsDailyAggregate`: date, coarse approved dimensions, event type/count and deduplication source. Store no exact user coordinates or conversation/health content. Optional raw analytics collection needs separate consent and short retention. Operational booking counts derive from domain events rather than browser clicks.

Privacy request worker revokes sessions/shares, removes/pseudonymizes eligible rows and objects, calls processor deletion APIs when applicable and records minimal completion evidence. Use a purge tombstone ledger so restores reapply deletions. Retention/holds are described in [SECURITY.md](SECURITY.md); foreign-key design must support those exceptions without blanket soft-delete retention.

## Index and migration verification

At introduction, each domain needs fresh/upgrade migration tests, constraints tested by direct DB writes where meaningful, and repository-level cross-user tests. M4/M5/M8 require parallel transaction tests. Verify execution plans on representative owned geographic data, booking history and message sequences, not tiny empty tables alone. Page with stable (created_at, id), (distance, id), or conversation sequence keys; never expose unbounded table scans.

Create extensions/custom constraints via reviewed SQL migrations and preserve them during Prisma changes. Record extension privilege requirements and DB role separation (runtime vs migration). Run migration drift checks in isolated databases only. Do not deploy the entire logical design before its owning milestone has tests and a working slice.
