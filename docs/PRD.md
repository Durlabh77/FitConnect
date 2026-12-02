# FitConnect MVP product requirements

M4 detailed brief approved 1 December 2026: implement the real-provider adapter, manual India resolution, explicit browser geolocation, bounded radii, lazy Google map, current details/comparison and available-data filters. M4 includes only the transient external detail/compare slice; persistent independent owned records remain M5. All paid calls/maps activation remain unapproved, so code/offline evidence cannot establish real-search acceptance. Existing /api contracts and app layout remain authoritative. No claims, owner editing, trials, professional booking or schema expansion are authorized in this iteration.

Canonical revision: 13 November 2026, with the user's detailed M3 preview addendum approved 14 November. M1 planning and M2 foundation are implemented; M3 adds the synthetic UI preview, not a finished marketplace. [Execution plan](../PLANS.md) and [acceptance matrix](MVP_ACCEPTANCE.md) govern delivery. The former broad roadmap is [archived](archive/prior-vision/README.md).

M3 preview exception: the attached brief authorizes clearly fictional local/test gym cards, details/comparison and sample professional directories before their real M5/M8 domains. All synthetic facts, ratings/prices/experience and stock photos are labeled, ownership/credentials stay unverified and booking stays unavailable. These examples are excluded from staging/production rendering and search indexing. No live provider, real profile or inventory acceptance is satisfied by them.

## Purpose, audience and measurable outcome

Help adults in India choose a suitable gym and request a trial at a verified participating partner. Core journey: location search → real source-labeled results → details → comparison → directions or partner trial request → owner decision → user status. A request is not a booking confirmation.

Audiences: beginners seeking affordable guidance; regular exercisers comparing equipment/hours; gym owners/managers; trainers; qualified dietitians; scoped platform administrators. Discovery supports India-wide locations without claiming nationwide partner coverage. Accounts and requests require 18+ attestation; browsing is anonymous. English ships first with translation-ready strings, Indian address/PIN formatting, INR and Asia/Kolkata defaults. IANA timezone support is mandatory for professional schedules.

Measure only minimal operational funnels: successful search, profile view, comparison selection, submitted request, confirmed request, completed visit/session, cancellation/rejection and onboarding approval time. Server IDs deduplicate request/confirmation counts. Do not invent adoption, ratings or conversion targets; establish benchmarks from a real pilot. Advanced analytics and user tracking are outside MVP.

## Scope and integrity requirements

| ID | Capability | Required behavior |
| --- | --- | --- |
| FR-01 | Real discovery | Manual city/area/six-digit PIN and explicitly requested geolocation; radius, map/list, provider error/retry and source labels |
| FR-02 | Honest filters | Distance, confirmed membership price/term, independently known amenities/equipment and gym type; missing facts cannot match a positive filter |
| FR-03 | Details and compare | Public gym facts, directions, source-separated ratings, hours, facilities, terms and up to three comparisons |
| FR-04 | Accounts/favorites | Verified email, registration/login/logout/recovery, secure sessions, adult attestation and own saved gyms |
| FR-05 | Ownership | Claim evidence, independent admin review, conflict/appeal history and branch-specific grants only after approval |
| FR-06 | Owner management | Independent profile/photos, memberships/offers, amenities/equipment/hours and free trial offers/slots |
| FR-07 | Trials | Authenticated pending request, owner approval/rejection, transactional capacity, status/history/cancel/expiry and email |
| FR-08 | Professionals | Trainer/dietitian application, issuer-checked credentials, safe public profile/rates/languages/services/availability |
| FR-09 | Consultations | Pending request and professional approval with conflict prevention, history/cancellation and minimal issue handling |
| FR-10 | Trust/admin | Scoped claims/credentials/listings/complaints/reviews/booking issues and audited sensitive actions |
| FR-11 | Privacy/notifications | Private settings, own data export/deletion, minimum transactional email and in-app notification history |
| FR-12 | Quality/discoverability | Mobile-first WCAG 2.2 AA critical flows; crawlable approved first-party profiles; accurate metadata/canonicals/sitemap |

Deferred: live chat/video, payment processing/subscriptions, automated diet/workout plans, food tracking, challenges/referrals/community/buddy matching and advanced gym analytics. Do not expose placeholders claiming these work. Professional rates describe services; FitConnect does not collect or settle money. Initial gym trial offers are free.

## Homepage and navigation

Header: logo/Home, Explore Gyms, Find Trainers, Dietitians, For Gym Owners, Login (account menu after authentication).

Exact hero headline: **Find your perfect gym. Build your best self.** Prominent city/area/PIN field, Search and separate Use my location action. Never request permission on mount. Explain request purpose before calling geolocation; denial/unavailability retains manual entry. Do not automatically run nearby searches before location selection.

Homepage sections: nearby results after explicit location; filters and comparison CTA; participating trial offers only when active verified partner inventory exists; featured verified trainers/dietitians selected from real published approved records without an implied paid ranking; beginner resources and general goal journeys; gym partner onboarding CTA; accessible contact/privacy/terms/footer and provider attribution. Hide unavailable professional/trial sections or show truthful empty states, never invented profiles/counters/testimonials. Beginner resources are reviewed static general education, not personalized medical/diet advice.

See [routes, components and wireframes](DESIGN_SYSTEM.md) and [five end-to-end journeys](USER_JOURNEYS.md). Save/trial actions preserve intended destination across login, but require confirmation of the actual request after authentication; never auto-submit on redirect.

## Discovery, profile and comparison semantics

Radius options 1/3/5/10/25 km; API maximum 50 km. Distances are approximate straight-line values only where the source permits computation; do not imply driving distance. Manual resolution can return several candidates and requires user choice. Invalid PIN produces field feedback; a valid unsupported/empty location produces a useful empty state, not invented coverage.

Use Google Places (New) Nearby/Text/Details with explicit field masks and compatible Google Maps display. Google setup has not been approved: demo adapter must be visibly synthetic; real integration stays blocked until approval and live verification. [Integration requirements](INTEGRATIONS.md) define allowable fields and source behavior.

Separate externally sourced information from independently submitted partner facts. Distinguish provider fetched time, field-specific owner confirmation date, credential review date and ownership status; one generic verified badge must not imply all facts were checked. Store permitted IDs, not copied provider listings. Deduplicate only via reviewed ID linkage and identify both data sources on linked records. External-only results can offer directions and a claim entry, never a partner trial request.

Partner detail includes own address/public business contact, photos with rights, regular/holiday/overnight hours, equipment, amenities/facilities, membership terms, offers and trial slots. Missing fields show Not provided/Not confirmed, not zero/false. Provider ratings/reviews remain source-labeled and separate from eligible FitConnect reviews. Never invent Google ratings or combine them into a FitConnect average.

Verified-price filter operates on current owner-confirmed terms: show currency, duration, joining fee if any, tax treatment/unknown state, validity and confirmation date. Do not silently compare annual-payment equivalents to monthly contracts. Amenities/equipment filters apply ALL selected values to known partner facts; unknown is not absence or confirmation. Post-filtering a bounded provider response must disclose incomplete coverage, with source-specific sorting/pagination and no global total claim.

Compare up to three locations, including external references legally retrieved for current display. Stable rows: membership terms/confirmation, hours, amenities/equipment, distance if available, source-specific ratings and partner trial eligibility. Reject a fourth selection accessibly. Mobile comparison may scroll with persistent row labels; core forms must not overflow.

## Verified owners and free trials

Claim submission collects only necessary independent business-control evidence. Independent reviewer records method, date, decision and reason; claimant cannot approve own claim. Conflicting claims need manual review and do not silently transfer ownership. Approval creates only reviewed location grants; rejected applicants retain their application status but no editing rights. Suspension disables new submissions/approvals and notifies affected users about outstanding commitments.

Owners manage scoped profiles, verified prices, equipment/amenities, hours, free trial offers, explicit slots/capacity, deadline and terms. Pending requests reserve nothing. A slot displayed as requestable is not a promised booking. Each request targets one offered slot and snapshots accepted rules. At slot start, unresolved pending requests expire; background workers catch up while every mutation independently checks current time/state.

Owner confirmation must atomically check current listing/offer/grant/deadline/capacity, allocate one place, append status/audit/outbox and commit. Full/conflicting approval returns a conflict and leaves the request pending until rejected, canceled or expired. Confirmation email cannot precede the committed decision. Cancellation before start is available to user/provider; after start, completion/no-show or admin issue resolution applies. No direct reschedule in MVP: submit a separate request and explicitly cancel an old commitment. Do not silently release a confirmed place on a new submission.

## Professionals and consultations

Profiles show actual reviewed qualification scope/date, experience, languages, specialties, rates, service duration/buffers, online/in-person format and public service location. Documents/IDs/home contact remain private. Qualification is a documented issuer/evidence review, not an unsupported claim of universal Indian medical licensing. Verified dietitian status requires the dietitian rubric; trainer status does not confer it.

Availability is recurring local wall-time rules plus IANA zone, lead time/horizon and time off. Show proposed UTC-backed slot in user and professional zones when different. Availability is advisory until approval. Pending requests do not block; confirmed intervals and service buffers cannot overlap across any services for the professional. Price/duration/terms snapshots do not change when the profile changes. Credential expiry/suspension stops new requests and confirmations, preserves history, and triggers review of existing commitments.

MVP supports booking requests and transactional email, not ongoing consultation chat/video or sensitive plan uploads. Cancellation/issue history is private to involved parties and specifically authorized support. Minimal genuine reviews require a completed eligible appointment, one review per booking and moderation; self-review/conflicted owner/professional review is prohibited.

## Privacy, design and release standards

Only public business coordinates are stored as appropriate partner data; exact user coordinates are ephemeral and excluded from history/analytics/logs. Export/deletion are working scoped jobs, not buttons returning dummy success. Document retained security/booking evidence and processor exceptions honestly. No diet/health questionnaire in MVP. Future nutrition requires minimal explicit consent, licensed validated source estimates, Indian preferences and qualified review; no diagnosis/prescription claims.

One shared navy/charcoal/off-white/lime component system covers public and role dashboards. All screens specify loading skeletons, empty, error/retry, partial results, unknown values, permission denial and suspension. Test 360/768/1440 px, keyboard access and zoom; maps always have a usable list alternative. Photos require an asset register and appropriate rights; generated/stock photos must never represent actual partner premises as factual evidence.

Release requires live Google discovery, actual onboarded partner data, operational mail/private storage/scanning, scoped admin verification, security/privacy review and staging evidence. A local demo is not a production-ready MVP. Quantitative QA and manual gates are in [MVP_ACCEPTANCE](MVP_ACCEPTANCE.md).
