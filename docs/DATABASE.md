# FitConnect MVP logical database

M4 introduces **no Prisma schema change or SQL migration**. Existing PostgreSQL/PostGIS, runtime permissions, seed and migration history are preserved. Google payloads, photos, geocoded areas and user search coordinates remain transient, not copied into tables. The read-only owned-catalog enrichment interface currently returns no matches; validated ID matching/provenance is tested using synthetic repository data only. Actual independent profile/reference/membership/catalog tables and their PostGIS queries belong to M5, with ownership/trials later. Passing M4 regression tests does not imply a populated partner catalog.

M2 implements only users, user_roles and system_checks in apps/api/prisma, plus additive PostGIS/btree_gist extension setup. The remainder is a logical design introduced by each later milestone's tested slice. [API](API.md), [request journeys](USER_JOURNEYS.md), [security](SECURITY.md) and [M2 report](M2_REPORT.md) define access and evidence. No authentication or marketplace endpoints ship in M2.

M2 notes: UserRole has one user/role composite primary key; grant actor/revocation/audit fields arrive with actual access management in M6. Custom SQL already enforces normalized email, required active identity, nonempty display name, role uniqueness and FKs. Development seeds contain one nonpersonal operational fixture and no accounts/gyms. Runtime readiness works without that fixture; tests roll back temporary identity rows and never reset a database.

## Conventions and ownership

PostgreSQL 17, supported PostGIS 3.x and btree_gist; UUID PKs, snake_case SQL mappings, UTC `timestamptz` instants, created/updated timestamps and optimistic `version` on editable resources. Recurring schedules store IANA zone + local weekday/time/date; absolute requests retain selected zone and UTC instants. Money is BIGINT minor units + ISO currency, initially INR. API serializes only explicitly checked safe integer values; never floating-point prices or implicit BigInt JSON.

One gym_profile is one physical branch, not an entire national brand. Ownership grants are per profile and permission. An independently maintained public gym record is distinct from an external provider reference. Generic client role flags do not establish ownership/qualification.

Use normalized catalogs/joins, FKs, NOT NULL/CHECK/unique constraints and indexes on queried FKs. Bounded immutable rule/price snapshots, allowlisted event metadata and encrypted value objects are intentional JSON exceptions; gym equipment/amenities/prices are not opaque JSON. Runtime DB role cannot change schema or update/delete audit/history. Financial/health/chat tables are not created in MVP.

Deletion defaults to RESTRICT for history and identity references needed for minimal retained records; explicitly cascade disposable owned joins through a reviewed purge job. Pseudonymization is allowed only for documented retention reasons. A soft-delete flag alone is not erasure.

```mermaid
erDiagram
  USER ||--o{ GYM_GRANT : receives
  GYM_PROFILE ||--o{ GYM_GRANT : scopes
  GYM_PROFILE ||--o{ GYM_MEMBERSHIP : offers
  GYM_PROFILE ||--o{ GYM_TRIAL_OFFER : offers
  GYM_TRIAL_OFFER ||--o{ TRIAL_SLOT : schedules
  TRIAL_SLOT ||--o{ TRIAL_REQUEST : requested
  USER ||--o{ TRIAL_REQUEST : submits
  PROFESSIONAL ||--o{ PROFESSIONAL_SERVICE : offers
  PROFESSIONAL_SERVICE ||--o{ CONSULTATION_BOOKING : requested
  USER ||--o{ CONSULTATION_BOOKING : submits
  GYM_EXTERNAL_REF ||--o| GYM_EXTERNAL_LINK : links
  GYM_PROFILE ||--o| GYM_EXTERNAL_LINK : links
```

## Identity and operational foundations

| Table | Principal fields | Integrity / access |
| --- | --- | --- |
| `users` | id, normalized_email, password_hash, display_name, status, adult_attested_at, email_verified_at, locale | Unique active email; USER default only; deleted subjects may be pseudonymized with erased email/password; no public private-email serializer |
| `user_roles` | user_id, role, granted_by, granted_at, revoked_at | Unique active user/role; ROLE enum USER/OWNER/TRAINER/DIETITIAN/ADMIN; elevated grants audited and never self-assigned |
| `admin_permissions` | user_id, permission, granted_by, revoked_at | Unique active user/permission; separate claims/credentials/moderation/privacy/audit/access scopes |
| `sessions` | id, user_id nullable only preauth, token_digest, csrf_digest, idle/absolute expiry, revoked_at, mfa_verified_at, coarse device | Unique token digest; user/expiry indexes; no raw bearer token |
| `auth_tokens` | user_id, purpose, digest, expires_at, consumed_at | Unique digest; purpose-specific single-use verification/reset/invite; expiry index |
| `mfa_credentials` / `mfa_recovery_codes` | user_id, encrypted secret, last accepted timestep; hashed recovery codes/consumed_at | Admin MFA, replay-safe proof; secret never public |
| `notice_versions` / `consent_events` | immutable purpose/version/content hash; user decision/time/notice FK | Unique notice purpose/version/locale; append-only evidence, separate marketing consent |
| `privacy_requests` | user_id, kind, status, verified_at, completed_at, artifact_media_id?, artifact_expires_at | Own scope + privacy staff; bounded export artifact and minimal completion proof |
| `system_checks` | id, unique key, nonpersonal value | M2 dev/test operational fixture only; production readiness cannot depend on demo seed |

Users in DELETED/SUSPENDED cannot authenticate/request. Role status alone never bypasses gym grants or professional publication/credential state. Privacy export excludes restricted datasets and other people's private evidence.

## Partner catalog, external identifiers and claims

| Table | Principal fields | Integrity / indexes / privacy |
| --- | --- | --- |
| `gym_profiles` | id, unique slug, name, description, independently supplied address/city/state/PIN, public business contact, geography point, timezone, publication_status, ownership_verified_at | DRAFT/PUBLISHED/SUSPENDED/ARCHIVED; six-digit PIN if supplied; GiST point, publication/city index; provenance required for independently stored fields |
| `gym_external_refs` | id, provider, provider_place_id, identifier_checked_at | Unique provider/place ID; no names, addresses, ratings, photos or reviews copied from provider payloads |
| `gym_external_links` | gym_profile_id, external_ref_id, reviewer_id, reviewed_at | Unique profile/provider and external_ref; confirmed same-branch association only; no automatic content transfer |
| `gym_field_provenance` | gym_id, field_key, source_kind, submitted_by, confirmed_at, valid_until? | Unique current gym/field; independent OWNER/ADMIN/LICENSED source; verification is per fact, not a blanket badge |
| `gym_grants` | gym_id, user_id, permission, granted_by, revoked_at | Unique active gym/user/permission; MANAGE_CONTENT/PRICES/TRIALS/TEAM; target index; staff grant cannot exceed inviter scope |
| `gym_claims` | claimant_id, target_gym_id? or external_ref_id?, status, submitted_at, reviewer_id?, decided_at, reason_code | Exactly-one-target check; partial active-claim uniqueness per claimant/target; reviewer != claimant; status/time queue indexes |
| `gym_claim_history` / `claim_evidence` | claim transitions/reason/actor/time; claim/media/method/retention | Append-only history, private evidence; state SUBMITTED/UNDER_REVIEW/APPROVED/REJECTED/WITHDRAWN/REVOKED |
| `amenities` / `gym_amenities` | catalog code; gym/amenity, presence, confirmed_at | Unique catalog code and gym/amenity; PRESENT/ABSENT explicitly recorded, missing join means UNKNOWN |
| `equipment` / `gym_equipment` | catalog; gym/equipment, presence, quantity?, confirmed_at | Unique join; nonnegative count if known; unknown quantity not zero |
| `gym_types` / `gym_type_links` | catalog and gym/type join | Unique catalog/join; no provider-derived owned tags without independent source |
| `gym_hours` / `gym_hours_exceptions` | gym, weekday/time/end_day_offset; gym/local_date/closed/intervals | Weekly multi-interval hours; overnight bound checks; unique exception date replaces weekly rule; IANA timezone on profile |
| `gym_memberships` | gym_id, name, term_count/unit, amount_minor/currency, joining_fee_minor?, tax_mode, valid dates, owner_confirmed_at, status | Current term/price index; nonnegative amounts; UNKNOWN tax distinct; retain version history rather than overwrite accepted facts |
| `gym_membership_features` / `gym_offers` | membership/feature catalog joins; same-gym offer/membership, dates/terms | Unique feature joins; composite membership/gym FK; no fake discounted baseline |
| `gym_photos` | gym_id, approved derivative_media_id, order, caption, rights_reference | Only scanned/sanitized approved public derivative; original evidence never public |
| `gym_staff_profiles` | gym_id, user_id?, public_name/title, approved_photo?, publish_consent_at | Private account != public profile; no private phone/home address by default |

Claims targeting an external ID do not create populated owned listings. On approval, create independent DRAFT profile and grant if needed, link the reviewed ID, then require independent content/publication review. Active owner approval and field confirmation dates remain distinct. Store only required verification facts; raw evidence has a purge schedule.

## Trial offers and requests

| Table | Principal fields | Integrity / indexes |
| --- | --- | --- |
| `gym_trial_offers` | gym_id, title, rules_version, eligibility, request cutoff, status, active interval | Unique id/gym composite key; free-only MVP, no payment columns/checkout; active dates checked |
| `trial_slots` | offer_id, gym_id, start_at/end_at, timezone, capacity, allocated_count, version | Composite offer/gym FK; end > start; capacity >0; 0 ≤ allocated_count ≤ capacity; unique offer/start; date/status indexes |
| `trial_requests` | user_id, slot_id, gym_id, status, accepted_rules_snapshot, confirmed_at, terminal_at, version | Composite slot/gym FK; one active PENDING/CONFIRMED user/slot via partial unique index; user/start, gym/status and slot/status indexes |
| `trial_request_history` | request_id, from/to, actor/system capability, reason, occurred_at, unique event_key | Append-only; request/time pagination; history contains no unrelated private notes |

Status enum for trials and consultations: **PENDING, CONFIRMED, REJECTED, CANCELED, EXPIRED, COMPLETED, NO_SHOW**. PENDING may transition to CONFIRMED/REJECTED/CANCELED/EXPIRED. CONFIRMED may cancel before start or complete/no-show at/after the session end. Terminal states cannot be arbitrarily reset. Pending expires at proposed start, enforced synchronously in decisions as well as by worker. No IN_PROGRESS/HELD/payment state in MVP.

Pending consumes zero places. `allocated_count` counts confirmed/completed/no-show allocations for that slot; cancellation before start releases a confirmed allocation once. Past completed/no-show allocation is historical, not reusable capacity. Admin corrections are audited explicit corrective operations, not direct status edits.

Trial confirmation protocol: authenticate active actor/grant; lock slot; lock/guard request PENDING/version and time; recheck profile/offer and accepted rules; if space, atomically increment allocated_count and set CONFIRMED; insert history + audit + outbox + idempotency result in same transaction; acknowledge only after commit. At capacity, return 409, leave pending unchanged. Cancellation/offer editing uses the same slot lock ordering and guarded transitions. Capacity cannot fall below allocated_count; a slot's time/offer cannot move across existing commitments.

## Professionals and consultations

| Table | Principal fields | Integrity / indexes / privacy |
| --- | --- | --- |
| `professionals` | unique user_id/slug, profession TRAINER/DIETITIAN, public bio, experience, timezone, verification/publication status | Directory profession/status index; user cannot set verification; unverified/unpublished absent from verified directory |
| `professional_credentials` | professional_id, issuer/type/public title, evidence_media_id, encrypted identifier?, issued/expires_at, status | Private documents and references; professional/status/expiry indexes; null expiry explicitly allowed |
| `credential_reviews` | credential_id, reviewer_id, method, checked_at, decision, reason, recheck_due | Append-only independent review; issuer/qualification rubric recorded; no self-review |
| `specialties` / `professional_specialties`, `languages` / `professional_languages` | approved public catalogs and unique joins | No implied clinical specialty/license without reviewed basis |
| `professional_services` | professional_id, title, duration, buffers, informational amount_minor/currency, format, safe public location?, rules_version, status | Unique id/professional key for composite FK; positive bounded duration, nonnegative buffer/amount; no home address by default |
| `professional_schedules` | unique professional_id, IANA timezone, request lead/horizon, version | Shared row-lock target for approvals, availability and time-off changes |
| `professional_availability` | professional_id, weekday/wall intervals/effective dates, service_id? | Composite service/professional FK; dates/times validated; bounded recurrence expansion |
| `professional_time_off` | professional_id, UTC start/end, private reason? | Valid interval; professional/time index; conflict checks under schedule lock |
| `consultation_bookings` | requester_id, professional_id, service_id, UTC start/end, blocked_start/end, display zone, status, price/duration/rules snapshots, version | Composite service/professional FK; valid/enclosing blocked interval checks; user/time and professional/status/time indexes; no double active same user/service/start request |
| `consultation_history` | booking_id, transition/actor/reason/time/event_key | Append-only, unique event key and booking/time index |

Professional approval protocol: lock schedule row; recheck current verification/publication/service, accepted policy, proposed UTC interval/timezone and time off; guard pending version/time; confirm interval and insert history/audit/outbox/idempotency result. Validate service buffers across all services, not only the selected one. Request-time lead/horizon is captured; confirmation must still be before start and within current eligible schedule, without silently changing the proposed interval.

Illustrative exclusion constraint, to be implemented/tested in reviewed SQL at M8:

```sql
EXCLUDE USING gist (
  professional_id WITH =,
  tstzrange(blocked_start_at, blocked_end_at, '[)') WITH &&
)
WHERE (status IN ('CONFIRMED', 'COMPLETED', 'NO_SHOW'));
```

btree_gist supplies UUID equality; adjacent half-open intervals work. PENDING is intentionally excluded. No `now()` predicate. [PostgreSQL range constraints](https://www.postgresql.org/docs/current/rangetypes.html) provide the primitive. Map exclusion violations to `409 SLOT_UNAVAILABLE` without disclosing the other requester. Time-off/availability updates lock the same schedule and reject conflicts with confirmed commitments until an explicit cancellation/issue workflow resolves them. Deadlocks/serialization failures use bounded retry and stable lock ordering.

## Favorites, genuine reviews and moderation

| Table | Principal fields | Integrity / access |
| --- | --- | --- |
| `gym_favorites` / `external_favorites` | user/gym or user/external_ref | Composite PK; current permitted details fetched, not stored from provider; no unconstrained polymorphic ID |
| `professional_favorites` | user/professional | Composite PK; available with M8 profiles |
| `reviews` | author, trial_request_id? or consultation_id?, rating/body/status, published_at | Exactly one typed completed-booking target; unique each target; rating 1–5; author/target eligibility enforced; no self/conflicted review |
| `review_revisions` / `review_replies` | review, author/moderator, text/time | Edited review returns to moderation; subject reply cannot overwrite source rating |
| `reports` / `booking_issues` | reporter, typed review/gym/professional/trial/consultation target FKs, category, encrypted detail?, status | Exactly-one-target checks; own case/scoped reviewer; no generic target string losing FK integrity |
| `moderation_actions` | report/typed target, action, reviewer, reason/time | Append-only; publish/hide/suspend decisions audited; no review fabrication |

Only published eligible first-party reviews affect FitConnect aggregates. Provider ratings stay distinct/transient. Aggregates are derived/rebuildable, not owner-editable columns. Minimal complaint evidence is purpose-limited; no chat transcript table or public health profile.

## Notifications, audit, uploads and reliability

| Table | Principal fields | Integrity / privacy |
| --- | --- | --- |
| `notifications` | user_id, safe template/resource, read_at, dedupe_key | Unique user/dedupe; user/read/time index; no private narrative in previews |
| `notification_preferences` | user/category/channel/enabled/consent ref? | Unique user/category/channel; transactional vs optional marketing distinct; marketing not enabled by default |
| `outbox_events` / `delivery_attempts` | event type/resource/minimal payload, state/run_after/lease/attempt; destination/event result | Unique event/destination; at-least-once processing/deduplication, dead-letter queue; no confidential payload copy |
| `idempotency_records` | actor/operation/key/request_hash, result resource/status, expires_at | Unique actor/operation/key; replay same result; reject changed payload; retain ≥24 h plus permanent domain event uniqueness |
| `media_objects` / `media_derivatives` | uploader/typed parent, private key, MIME/bytes/checksum/scan state/retention/rights; sanitized derivatives | Quarantine first; opaque object key; no signed URL stored; private/public originals separated |
| `audit_logs` | actor/capability, permission/action, typed target, timestamp, request ID, reason, allowlisted diff | Append-only runtime role; actor/time + target/time indexes; no documents/secrets/private narratives |
| `deletion_tombstones` | pseudonymous subject/object ID, purge time/reason category | Minimal restore-time deletion replay; no erased content retained |

A sensitive decision and its audit/history/outbox must commit atomically; audit failure rolls back the action. Notifications are delivery outcomes, not the source of booking status. Expiry/retention workers are idempotent and synchronous endpoints recheck state/time rather than trusting worker punctuality.

## Migration and test requirements

Add tables/SQL with the owning milestone. Test empty/upgraded schema, FK/unique/check violations, tenant scoping, real race cases and execution plans for owned radius search. Page with stable created/time+ID or supported provider cursor; cap scans and arrays. Preserve custom constraints during Prisma changes. No production `db push`, destructive resets, automatic cascade erasure of audit/history or unsupported extension fallback. See [security retention](SECURITY.md) and [acceptance](MVP_ACCEPTANCE.md).
