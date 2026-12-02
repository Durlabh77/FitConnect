# FitConnect product requirements and experience design

Version 0.1 · 13 November 2026 · proposed, awaiting M1 approval. This is a product specification, not a claim of implemented features. Delivery scope and approval boundaries are in [PLANS.md](../../PLANS.md).

## Product purpose and audience

FitConnect helps adults in India discover trustworthy gyms, compare understandable memberships, book confirmed trials and professional sessions, communicate privately, and build practical fitness/nutrition routines. Trust depends on displaying what is known, who supplied it and when it was checked.

Primary audience: adult fitness beginners and returning exercisers, including people seeking women-only environments, familiar Indian foods, regional-language professionals and transparent costs. Secondary audiences: independent/multi-location gym operators, personal trainers, qualified dietitians and a small trust/operations team. English ships first with translation-ready strings, Indian address/PIN formatting, INR and Asia/Kolkata defaults. Professionals can list supported languages. No launch city or national coverage claim is made yet.

Accounts and sensitive plans are 18+ at initial launch. Anonymous public discovery remains available without registration. Minors' onboarding and guardian consent are outside the initial product. No diagnosis, medical treatment, guaranteed outcome, automated medical diet or harmful calorie restriction is offered.

## Roles and jobs

| Role | Main tasks | Limits |
| --- | --- | --- |
| Fitness user | Search, compare, favorite, book, chat with eligible professionals, manage consent/plans | Own account/booking/private data only |
| Gym owner/manager | Claim gyms; manage authorized branches, prices, packages, slots, staff and trials | Approved grants for specific branches; no automatic right to user health/chat |
| Personal trainer | Publish reviewed profile/services; manage availability, appointments and permitted fitness plans | Own services/bookings and explicitly shared client data |
| Qualified dietitian | Same professional tools plus dietitian review of shared meal plans | Verified dietitian status required to approve nutrition advice |
| Administrator | Review evidence/listings/credentials/reports, handle disputes/payment exceptions, see aggregate operations | Scoped privileges, MFA and audited actions; no general conversation monitoring |

A person can hold several approved roles and switch dashboard contexts. Submitting an application does not grant ownership, verified status or privileged roles. Owners can invite staff with limited location grants. Dietitian qualification is a documented issuer/credential review, not a blanket claim of government licensing.

## Core journeys and requirements

### FC-DISC — local discovery

From the landing page, a visitor enters city, area or six-digit PIN; a separate Use my location action explains its purpose before requesting browser permission. Denial, unavailable geolocation and provider downtime leave manual search usable. Exact location is ephemeral by default; saved searches use an opt-in coarse area. Radius options start at 1/3/5/10/25 km with a server maximum of 50 km.

Results offer accessible list/map views, synchronized selection and responsive filter controls. Filters: owner-confirmed price, source-labeled rating, opening hours/open now, distance, amenities, equipment, women-only options and gym type. Filters must state coverage: a record with unknown equipment, hours or price cannot satisfy that filter. External provider search is bounded; local post-filtering must disclose incomplete coverage, supported sorting and lack of total counts. Do not pretend a provider response is an exhaustive gym index.

Every result identifies source, partner status, last fetched/verified time and missing fields. Prices show rupees, term, fees/tax treatment, validity and owner confirmation date. Comparisons do not treat an annual fee as a monthly commitment; any monthly equivalent is explicitly calculated and labeled. Women-only hours differ from a women-only facility and are displayed separately. Distance is approximate straight-line distance unless a licensed routing result explicitly supplies travel distance.

Gym details include independently supplied address/directions, rights-cleared photos, public business contact, regular/holiday/overnight hours, equipment, amenities, facilities, authorized staff, offers, membership options, genuine reviews and partner trial availability. Unknown fields show Not provided or Not confirmed; zero is not a default price/rating. No staff private phone numbers are exposed.

External provider information appears in an attributed section with provider-required links, author credits and map branding. First-party/owner data and FitConnect reviews remain distinguishable from external ratings/reviews. External-only references are not silently converted to owned profiles or indexed location pages. Owners can start a claim using a provider reference, then independently submit listing information and evidence.

Compare up to three locations. Desktop uses an accessible row/column table; mobile uses horizontally scrollable aligned cards with persistent field labels. Empty cells explicitly state unknown. Selection persists locally without exact location or private data. Guests can compare; saving favorites requires an account. A fourth selection triggers an accessible explanation.

Acceptance examples: no automatic geolocation prompt; unsupported PIN yields a useful empty state; missing price cannot match verified-price bounds; opening calculation handles overnight/holiday schedules; provider quota failure retains owned results and an honest partial-results notice.

### FC-IDENT — accounts and permissions

Email/password registration, email verification, sign-in, recovery, logout and session management form a complete flow. Use generic recovery responses; verification/reset tokens expire and are single-use. User dashboard includes upcoming/history bookings, saved gyms/professionals, plans, messages, settings and privacy controls. Administrative access requires MFA. Owners/professionals apply through a reviewed workflow and see pending/rejected/expired states with appeal instructions.

Sensitive fields are voluntary and separate from basic identity; location is never a mandatory account field. Users can export current data, correct it, withdraw consent and request deletion with clear status and retention exceptions. Transactional notices are separate from optional marketing. No prechecked marketing or sensitive-data consent.

Acceptance: user A cannot read or mutate B's account/bookings/favorites; an owner role without a location grant cannot manage a gym; reset revokes sessions; removal of a privilege takes effect on subsequent API/socket operations.

### FC-OWNER / FC-TRIAL — ownership and gym trials

Claims progress submitted → under review → approved/rejected/withdrawn, with suspension/revocation after approval. Reviewer checks business-control evidence against independently sourced public contact/registration, records method/date/reason, and grants only reviewed locations. Evidence is private and temporary. Conflicting claims need manual resolution; no automatic transfer or payment-based verification. Claimants cannot approve their own claim.

Approved managers edit branch content, confirm prices and publish packages with slot capacity, eligibility, booking deadline, cancellation/no-show rules and whether confirmation is immediate or requires approval. A request is visibly pending; only a confirmed allocation is a booking. Requested and confirmed active allocations count against capacity. Inventory is transactional, not a static Buy trial button.

Owners see only trial attendees/contact needed for attendance. Users receive an in-app confirmation/status history and cancel according to the version of rules accepted at booking. Rescheduling is a new slot allocation plus atomic release of the old one. Waitlists are deferred. Completed trials may enable one genuine first-party review, subject to moderation. Owners may reply/report but cannot edit or erase unfavorable reviews directly.

Acceptance: concurrent allocation cannot exceed capacity; cancellation/retry releases one place once; claim approval and sensitive changes create audit events; suspension prevents new trials and triggers handling of existing commitments rather than silently deleting them.

### FC-PRO / FC-BOOK — professional marketplace

Search trainers/dietitians by profession, specialty, reviewed credential status, languages, experience, session format, service price, rating and availability. Profiles show verification scope/date, credentials safe to publish, service duration, transparent rates/fees, timezone, availability, online/in-person location and cancellation rules. Private credential documents and home addresses never become profile fields by default.

Professionals configure recurring local-time schedules, service duration/buffers, time off, lead time, booking horizon, delivery format and prices. User selects a concrete UTC-backed slot displayed with local timezone. If client and professional zones differ, show both. Ambiguous/nonexistent local times require explicit resolution. An availability display is advisory until transactionally confirmed.

Booking uses immutable service/price/rule snapshots and a status history. Overlapping appointments, including service buffers and different services for the same professional, are prevented by PostgreSQL. Updates to availability serialize with booking creation. Existing bookings are not silently moved by later schedule/price changes. Users can view/cancel their appointments; professionals can manage their assigned work; both can submit a dispute. Reviews require an eligible completed booking, one review per booking and moderation.

Before payments ship, only explicitly free services may be confirmed; paid offerings remain unavailable for checkout. After M8, a short expiring hold reserves the interval, and verified payment completes it. A late captured payment cannot force a conflicting booking.

### FC-CHAT — private consultations

Text-only one-to-one conversations become available to the booked user and assigned verified professional after a confirmed professional appointment. Initial send window: confirmation through seven days after completion, or 24 hours after cancellation for wrap-up; participant blocking, suspension or revoked grants disables sends immediately. Participants retain authorized history until retention/deletion rules remove it. Product may adjust this policy before M6, with tests and clear notices.

Persist text, paginated history, unread state and read receipts. Messages use server order and client idempotency IDs; reconnect resumes from persisted history. Receipt means read by participant, not delivered clinical advice. Users may block/report a professional; reports include only evidence they explicitly choose to share. Admin has no routine browsing of messages, and notification previews contain no confidential text. No end-to-end encryption claim is made; encryption in transit/at rest and controlled server processing are disclosed. Attachments need separate scope approval. Video is optional M10a, permissioned, with expiring room tokens and no default recording.

### FC-PLAN — voluntary nutrition and exercise

Adult users can consent to a questionnaire covering goal, dietary style, foods avoided, allergies, activity, experience and schedule. Body measurements are optional only if a later reviewed feature actually needs them; initial templates do not require diagnosis, medical history, pregnancy status or aggressive calorie targets. A neutral safety notice directs people with medical needs to qualified care. Discovery and booking remain available without the questionnaire.

Meal suggestions emphasize familiar Indian combinations: for example dal/roti/sabzi or rice/curd/vegetables, with validated ingredient mappings and vegetarian/nonvegetarian variants. These names are recipe suggestions, not nutrition claims. Each actual plan provides editable portions in grams/clear household measures, ingredient quantities, raw/cooked basis and yield assumptions. Nutrition comes only from licensed validated food records; dataset/version/food IDs and estimate confidence are visible. Missing components produce incomplete totals, never invented values. Allergen avoidance covers substitutions and warns that cross-contamination cannot be assured.

Automated suggestions are labeled general guidance. No diagnosis, prescription, cure, rapid-weight-loss promise or unsafe restriction. Baseline generator is deterministic; adding an external model requires a separate data-sharing/safety review. Users edit/substitute meals and request qualified dietitian review with explicit data-sharing consent. Review is attached to an immutable version; later edits create an unreviewed draft. Workout templates indicate level, equipment, rest days, progressive options and stop/seek-advice cues, with no rehabilitation claims.

Acceptance: withdrawn consent stops generation/sharing; allergy/preference restrictions survive swaps; every shown nutrient number is traceable; missing licensed records suppress calculation; a revoked professional loses access; an edited approved plan no longer carries the previous approval.

### FC-PAY — commercial features, after working core flows

Candidate monetization: gym partner plans, explicitly labeled Sponsored placements, professional booking fees and optional user premium. Published offers explain the full payable amount, applicable taxes, platform fees, cancellation terms and any recurring billing before confirmation. No undisclosed ranking advantage. Organic ranking remains understandable and sponsored cards do not alter genuine ratings.

India-first hosted payment checkout (Razorpay candidate) handles card/UPI/payment data. Server creates orders from trusted snapshots; signed webhooks, deduplication and reconciliation establish final payment state. Include partial/full refunds, disputes, subscriptions/entitlements and payout accounting. No raw PAN/CVV, unapproved live charges, custodial wallet or automatic provider account setup. Provider marketplace eligibility, fees/GST/invoices and settlement terms are launch decisions.

### FC-ADMIN — trust and operations

Introduce restricted review tools when claims/credentials/reviews first ship. Expand to a unified M9 panel for listings/claims, professionals/credential expiry, genuine reviews/reports, booking disputes, payment exceptions, privacy requests, audit history and aggregate traffic/booking/conversion/partner metrics. Actions have reason, actor, target and immutable audit time. Separation of duties prevents self-approval. Analytics excludes chat/health content and exact user coordinates. Privileges are scoped; support does not automatically receive finance, credential evidence or transcript access.

## Visual design specification

Brand direction: premium, energetic and trustworthy, with editorial fitness photography and a strong task-first location search. Use the same tokens, layouts, content tone and components across public pages and dashboards.

| Token | Proposed value / treatment |
| --- | --- |
| Canvas | Midnight navy `#0B1220` |
| Surface / elevated surface | Charcoal navy `#141E2E` / `#1C2A3D` |
| Primary accent | Lime `#C6F44B`, dark text `#10170A` on filled buttons |
| Main / secondary text | `#F4F7FB` / `#B6C2D2`; verify contrast per surface |
| Borders | `#3B4C65`; input boundaries need 3:1 contrast where required |
| Typography | Self-hosted licensed Manrope variable with system fallback; tabular numerals for prices/times; body ≥16 px |
| Scale | 4 px spacing base; 12–20 px card radius; restrained shadows; 1200 px content container |
| Motion | Subtle transitions, reduced-motion support, no autoplay hero video |
| Status | Text + icon + semantic color; success/error/sponsored/verified never indicated by color alone |

Photography requires an asset register with source, creator, reuse license, model/property rights where needed and attribution. No generated image represents a real partner's premises or professional credentials. Compress to responsive AVIF/WebP with dimensions, lazy-load below the fold, and give appropriate alt text. No asset download is part of P0.

Key screens and hierarchy:

- Landing: concise value proposition, prominent city/area/PIN search + Use my location, useful category shortcuts, truthful how-it-works, professional discovery and partner CTA. No fabricated counters/testimonials. Navigation: Gyms, Trainers, Dietitians, Sign in; mobile menu remains keyboard accessible.
- Results: search summary and source/coverage notice; mobile filter sheet + list/map toggle; desktop filter sidebar and split list/map. Load maps on demand to protect bandwidth/privacy. Cards emphasize name, neighborhood, source-specific rating, confirmed price or missing state, relevant amenities and Compare/Save.
- Gym: gallery, name/provenance, sticky mobile action area; overview/prices/facilities/reviews/trials; exact cancellation/trial rules before booking. Public business location can be precise; user location stays private.
- Professional: identity/verification scope, language/specialties, transparent services, timezone-aware slot picker, rules and booking confirmation. Avoid unsupported health outcome claims.
- Comparison: stable field order for memberships, confirmation age, facilities, opening rules, distance and trial eligibility; distinguish annual/monthly terms.
- User dashboard: next appointment/trial, saved items, unread count, plans and privacy settings. Owner dashboard: authorized branch selector, inventory/attendees, content completeness, pending reviews. Professional dashboard: appointments, schedule, services, clients with explicit sharing and review requests. Admin uses the same component system with stronger review context.

Responsive behavior: test at 360, 768 and 1440 px, plus 200% zoom. Use a one-column mobile layout, stacked form sections, ≥44 px touch targets, visible focus, readable labels and error summaries. Bottom actions must not cover focused fields or content. Comparison may scroll horizontally with clear labels; core booking forms must not.

Every data screen specifies loading skeletons that preserve geometry, a first-use/empty state with a relevant action, retriable transient errors, permanent not-found/suspended states, permission-denied states, partial provider data and stale-data labels. Calendar controls need accessible text alternatives. Maps always have a complete list equivalent; dragging is never required. Announce async status changes and preserve focus after dialogs/errors.

## Discoverability and quality requirements

SSR public approved gym/professional pages; prerender stable marketing/policy pages where practical. Initial HTML contains meaningful text, metadata and canonical URLs. Use semantic headings, real addresses and accurate LocalBusiness/ExerciseGym or Person/Service JSON-LD only for publishable data. No invented aggregate ratings, fake FAQs or mass-generated city/PIN pages. Sitemap includes approved first-party URLs; external-only, private, synthetic, empty-search and suspended pages are excluded/noindex as appropriate. Indexing behavior is tested with JS disabled and raw responses.

Targets: WCAG 2.2 AA for critical flows; mobile field p75 LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 once measurable; prelaunch lab proxy documented separately. Owned-search API p95 ≤800 ms under the staging load defined in PLANS; provider latency/outages measured separately. Availability objective after launch is 99.5% monthly for core nonprovider flows, subject to hosting approval; monitoring must precede any SLA claim.

Product metrics are instrumented as minimal aggregate events: search → profile → compare/favorite → confirmed trial; professional view → confirmed booking → completed appointment; cancellation/no-show/dispute rates; onboarding approval time; verified-data freshness; accessible task success. A confirmed booking is counted once by server ID, not checkout clicks. Initial targets require pilot evidence; no invented conversion benchmark.

## Release scope, exclusions and decisions

Core release contains discovery, verified owners/trials, verified professional appointments, private text chat, voluntary safe plans, sandbox-validated monetization and trust operations. Video, habit/workout/meal tracking, challenges, badges, buddy matching and fraud-aware referrals need separate later approvals. No social feed, public health profiles, emergency support service, clinical treatment or raw payment handling.

Privacy/legal operation, dataset rights, map licensing/budget, professional verification rubric, actual pilot city/partners, cancellation/refund terms and hosting are explicit gates in [PLANS.md](../../PLANS.md). The product must remain honest and useful with providers mocked/disabled during local development. This document supplies design specifications; interactive screen implementation begins only in its approved milestone.
