# FitConnect MVP journeys and routes

See [PRD](PRD.md), [wireframes](DESIGN_SYSTEM.md), [API](API.md) and [acceptance IDs](MVP_ACCEPTANCE.md). Each journey specifies a complete flow and honest failure states. All account holders are adult users; roles can coexist, but each privileged action requires an active resource grant.

## J-A — anonymous discovery, comparison and directions

1. Open `/`; homepage renders the exact headline, manual input and truthful sections before JavaScript runs. No location prompt or search happens automatically.
2. Enter city/area/PIN, or select Use my location after purpose explanation. Resolve ambiguous manual input to a chosen India location. Denial/error falls back to manual search. Exact coordinates stay in request memory, not navigation history.
3. Open `/gyms` with coarse location summary; query API nearby/search; show source sections and partial-filter coverage. List is always usable without the map. Toggle map only when requested; selection in either view identifies the same result.
4. Inspect a partner-owned SSR `/gyms/:slug` or transient noindex `/places/:placeId`. Show independent partner facts and provider facts distinctly; no invented prices, ratings, hours, amenities or trials.
5. Select up to three references and open `/compare`; reject a fourth selection with accessible feedback. Unknown values remain unknown and terms stay comparable.
6. Select an approved provider directions link; do not include the user's precise origin by default. External-only gyms offer directions/claim entry, not a partner trial button. Save/request prompts authentication and preserves the intended target; never auto-submits after login.

Failure outcomes: invalid PIN is a field error; ambiguous location requires selection; empty results suggest another area/radius; provider failure shows retry and any valid owned results with a partial warning; missing setup shows explicit demo/blocked state locally. No cached fake-live replacement.

Milestones: M3–M5. Acceptance: AC-D01–AC-D09, AC-Q01–AC-Q04.

## J-B — account, favorite and partner trial request

1. Register at `/auth/register`, attest 18+, read terms/privacy, verify email using local test mailbox (development) or approved mail provider. Log in; unverified email cannot request services.
2. Save a gym; `/app/favorites` shows own saved partner/external IDs and legally refreshed details. Missing/suspended targets have an explicit state; no private data appears.
3. At a verified participating gym, read free offer, proposed slots, deadline and rules. Choose one and press **Request trial**. If logged out, return here after login and require another explicit submit.
4. API commits PENDING + accepted rule snapshot + history + outbox. Success says **Request submitted — awaiting gym confirmation**, not booked/reserved. No capacity is consumed.
5. `/app/trials/:id` shows current status and history. Owner confirms transactionally or rejects with a safe reason. Email references the request; authoritative status is read from API.
6. User can cancel pending/confirmed before slot start. Pending expires at start; confirmed becomes completed/no-show through authorized attendance actions. User can report a booking issue. Completed eligible trial enables one moderated genuine review.

Failure outcomes: suspended/nonpartner/expired offer blocks submission; duplicate submit returns the same request; full-at-approval returns conflict and pending remains pending; cancellation retries release confirmed capacity once. Logged-out/other-user access reveals no request details. Failed email delivery retries without rolling back the committed request.

Milestones: M6–M7. Acceptance: AC-A01–AC-A06, AC-T01–AC-T08, AC-N01.

## J-C — owner claim, review and trial management

1. `/for-gym-owners` explains proof requirements, free MVP trials and review. Authenticated user opens `/owner/claims/new`, choosing an owned record or permitted external place reference.
2. Independently submit business-control evidence; upload to private quarantine and finalize after validation/scan. Application remains pending; it creates no editing grant and does not import Google content into owned fields.
3. `/owner/claims/:id` displays own submission/status; admin independently checks evidence/control method. Rejection includes safe reason and resubmission/appeal instructions. Conflicting claims wait for manual resolution.
4. Approval creates active branch grants in the same transaction as decision/history/audit. Newly created independent gym profile starts DRAFT until content is complete and reviewed for publication. Existing independent profiles retain their explicit publication state. Ownership verification is distinct from field/price confirmation.
5. `/owner/gyms/:id` edits allowed content, public business contact, rights-cleared photos, hours/exceptions, equipment/amenities and membership terms. No arbitrary external data copying. Staff invitations cannot expand beyond the inviter's grant.
6. Configure free trial offer and explicit slot capacity/rules. `/owner/gyms/:id/trials` lists scoped requests and safe attendee info. Confirm rechecks inventory; reject/cancel/complete/no-show follow allowed state/time transitions.
7. Suspension immediately blocks new requests/confirmations and prompts an admin follow-up for existing confirmed commitments. It never deletes history or silently transfers gym control.

Failure outcomes: unavailable/malicious upload never becomes reviewer/public content; owner A cannot inspect gym B/evidence; no self-approval; stale edits return version conflict; capacity cannot shrink below already allocated commitments; conflict never masquerades as a successful confirmation.

Milestone: M7. Acceptance: AC-O01–AC-O05, AC-T01–AC-T08, AC-S03.

## J-D — professional credential review and consultation requests

1. At `/professional/apply`, trainer/dietitian submits minimum profile and issuer evidence. Application status is not a verified badge. Reviewer must be independent; policy distinguishes profession-specific qualifications.
2. After credentials are approved/current and public profile is complete, professional publishes safe title/bio/specialties/languages/experience, services, actual rates, online/in-person format, duration/buffers and IANA availability/time off.
3. Visitor browses `/professionals?type=trainer` or `type=dietitian`, then SSR `/professionals/:slug`. Unpublished/unverified profiles are absent from public verified directory and homepage features.
4. Verified adult user chooses an advisory service slot, sees both timezones when different and terms/rate. POST creates PENDING, no payment or reserved appointment.
5. Professional reviews `/professional/requests`; approval locks schedule and transactionally confirms only a valid nonoverlapping interval. Conflict leaves request pending. Requester sees `/app/bookings/:id` and receives status email.
6. Cancellation before start, pending expiry at start, attendance completion/no-show and minimal issue handling preserve history. No confidential chat, health questionnaire, recording or nutrition plan is introduced. Qualified review of future nutrition is deferred.

Failure outcomes: revoked/expired credentials stop new submissions/approvals; professional cannot see unrelated customers' bookings; time off conflicts with a confirmed commitment are rejected until explicitly canceled/resolved; nonexistent local times rejected, ambiguous times require explicit offset selection; displayed rates never trigger platform charging.

Milestone: M8. Acceptance: AC-P01–AC-P07.

## J-E — scoped admin trust and support

1. Admin identity is created by guarded local/bootstrap procedure, not public registration. Enrollment/login requires MFA; sensitive decisions require recent authentication.
2. `/admin/claims`, `/admin/credentials`, `/admin/gyms` show only queues authorized by named permission. Access to private evidence is authorized on every download; broad support role alone does not qualify.
3. Reviewer checks method/source/expiry, records reason and guarded state decision. One transaction writes decision, grants/publication effects if appropriate, audit and outbox. Self-approval is denied.
4. `/admin/reports` and `/admin/booking-issues` expose minimum reporter-selected evidence and related status. No transcript browser exists. Review moderators can approve/hide genuine content but cannot fabricate reviews or edit a rating as the user.
5. `/admin/privacy-requests` handles justified request exceptions; `/admin/audit` exposes safe sensitive-action records under separate permission. Contact/privacy pages identify operational support; no advanced analytics dashboard in MVP.

Failure outcomes: privilege removed during a session blocks the next request; stale decision fails instead of double granting; audit write failure rolls back the sensitive action; suspended listings/professionals disappear from publication/search and new-request eligibility.

Milestones: minimum controls M6–M8, unified review/hardening M9. Acceptance: AC-O01–AC-O05, AC-P01–AC-P02, AC-S01–AC-S06.

## Route/navigation map

| Context | Routes | Access / availability |
| --- | --- | --- |
| Public | `/`, `/gyms`, `/gyms/:slug`, `/places/:placeId`, `/compare` | Published partner content or transient permitted external view; demo always marked |
| Public professionals | `/professionals`, `/professionals/:slug` | Directory filtered by profession; verified/published only |
| Information | `/for-gym-owners`, `/resources`, `/resources/:slug`, `/contact`, `/privacy`, `/terms` | Reviewed static public content, no fake coverage or medical claims |
| Auth | `/auth/register`, `/auth/login`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/mfa` | Noindex; safe return target allowlist; no auto-submit |
| User | `/app`, `/app/favorites`, `/app/trials`, `/app/trials/:id`, `/app/bookings`, `/app/bookings/:id`, `/app/notifications`, `/app/settings`, `/app/privacy` | Own authenticated data, no-store/noindex |
| Owner | `/owner`, `/owner/claims/new`, `/owner/claims/:id`, `/owner/gyms/:id`, `/owner/gyms/:id/memberships`, `/owner/gyms/:id/trial-offers`, `/owner/gyms/:id/trials`, `/owner/gyms/:id/team` | Own applications; gym actions require active scoped grants |
| Professional | `/professional/apply`, `/professional`, `/professional/credentials`, `/professional/services`, `/professional/availability`, `/professional/requests` | Own application/profile/work; publication/approval require verified status |
| Admin | `/admin`, `/admin/claims`, `/admin/credentials`, `/admin/gyms`, `/admin/reviews`, `/admin/reports`, `/admin/booking-issues`, `/admin/privacy-requests`, `/admin/audit` | Named permission + MFA, no general sensitive-data access |

Header account menu switches only authorized contexts. Pending applicants gain no verified-management privileges. M3 now implements a separate demo journey: homepage manual query → `/gyms?q=Bengaluru` → URL-restored synthetic filters → demo detail → select at most three → `/gyms/compare?ids=...` → remove/refresh. Trial requests and directions are unavailable because these are fictional gyms with no inventory or coordinates. Temporary favorites/selection clear on reload; comparison URLs restore only the table. Native modal navigation/filters support Tab, Escape and focus return. Optional browser location is discarded, and denial retains manual entry.

`/trainers`, `/dietitians` and `/professionals/:id` provide searchable, filtered fictional examples, never verified professionals. `/resources`, `/resources/:slug`, `/for-gym-owners`, `/about`, `/contact`, `/privacy` and `/terms` are working informative pages; no contact or onboarding submission is invented. `/login` and `/register` remain disabled previews. The real journeys above remain unimplemented until their owning milestones. `/dev/diagnostics` remains local/test-only. All demo rendering is disabled in staging/production and all current preview pages are noindex.
