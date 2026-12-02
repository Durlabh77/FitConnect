# FitConnect design system, navigation and first wireframes

## M4 source-aware discovery behavior

Reuse M3 charcoal/navy, lime accents, typography, shared form/button/drawer/card states and layout. Live mode has a location-resolution choice panel, approximate-center notice, five radius choices, available-data filters and incomplete-coverage copy. Desktop Load map view reveals results and Google map alongside filters; mobile defaults to the list and switches to a full-width map with an easy return. Cards and markers share selection. A placeholder icon labels a location without treating stock imagery as real premises; provider photo loading is explicit on details. Unknown ratings/prices/equipment/hours remain unknown.

Google facts carry source/time/official branding and supplied credits; independent partner facts occupy a separate section. Nonpartners cannot request trials. The test map is explicitly synthetic with no geographic tiles; production never renders it. Config/quota/network/empty/location errors have accessible messages and retry/manual entry. Comparison keeps up to three ID-addressed columns, provenance in each header, a missing-place state and a horizontally scrollable mobile table. Exact user coordinates do not appear in navigation or visible copy. Current homepage real mode does not fetch listings before a deliberate search. See [M4 report](M4_REPORT.md) for actual browser evidence and remaining live map gates.

MVP design specification. See [PRD](PRD.md) and [journey/route map](USER_JOURNEYS.md). The [old concept](../output/fitconnect-preview.html) is historical exploration; it includes deferred features and is not the implemented frontend.

## Brand tokens and components

Premium, energetic and trustworthy: dark navy/charcoal surfaces, off-white typography and restrained lime actions, consistent across public/user/owner/professional/admin views.

| Token | Initial specification |
| --- | --- |
| Canvas | `#0B1220` |
| Surface / raised | `#141E2E` / `#1C2A3D` |
| Primary accent / text on accent | `#C6F44B` / `#10170A` |
| Main / secondary text | `#F4F7FB` / `#B6C2D2` |
| Interactive boundary | `#3B4C65`; verify required contrast on actual surfaces |
| Typography | Licensed self-hosted Manrope/system fallback, body ≥16 px, clear hierarchy; tabular prices/times |
| Layout | 4 px spacing base, 12–20 px card radii, 1200 px max content, one-column mobile |
| Motion | Brief functional transitions, reduced-motion support, no autoplay hero video |
| Status | Text/icon + color; separate ownership, credential, source and field-confirmation labels |

Use Tailwind tokens and shadcn-derived accessible primitives: buttons, text/search inputs, form error summary, checkbox filters, select, responsive dialog/sheet, tabs, table, cards, skeletons, status chips, pagination, toast/live status and calendar/time picker with text alternative. Do not rebuild unrelated styles for dashboards. One primary action per decision step; destructive actions explain consequences and use a confirmation dialog when irreversible.

Photography has source/creator/license/attribution/model-property rights in an asset register. Approved owner photos are sanitized derivatives, not stock photos presented as actual premises. Until licensed photos exist, abstract branded graphics are acceptable; never use Google photos outside the allowed display flow. Images have responsive formats/sizes, dimensions, alt text and lazy loading below the fold.

## Navigation and route behavior

M3 builds on the M2 primitives and retains approved navy `#0B1220`, surface `#141E2E`, lime `#C6F44B` and system font fallback. A typographic hero and locally served illustrative fitness photography introduce manual demo search. Consistent cards, explicit missing facts, native modal navigation/filter drawers, comparison tray/table and sample directories share one visual system. [ASSETS](ASSETS.md) records sources/licenses/hashes; professional portraits are illustrative CSS monograms. Default buttons rendered as links explicitly retain dark text on lime.

Navigation includes Explore gyms, Find trainers, Dietitians, Fitness resources, For gym owners, Login and Get started at `/gyms`, `/trainers`, `/dietitians`, `/resources`, `/for-gym-owners`, `/login` and `/register`. Account forms remain disabled. Synthetic details/comparison and sample profiles precede their future real domains. Mobile drawers trap Tab, support Escape/close, make the background inert and return focus. Filters have immediate controlled state, URL restoration and genuine async skeletons. Diagnostics remain footer-only in local/test. All preview pages are noindex.

Header: FitConnect logo → Home; Explore Gyms → `/gyms`; Find Trainers → `/professionals?type=trainer`; Dietitians → `/professionals?type=dietitian`; For Gym Owners → `/for-gym-owners`; Login → `/auth/login`. Mobile uses a labeled menu with keyboard/focus support. Account menu exposes only authorized contexts, settings/privacy and logout. Pending applicants see application status, not verified-management controls.

User dashboard: favorites/trials/consultations/notifications/account/privacy. Owner: branch selector/profile/prices/equipment-hours/offers/requests/team/claim status. Professional: profile/credentials/services/availability/requests. Admin: claims/credentials/gyms/reviews/reports/booking issues/privacy/audit under named permissions. Full route list is in USER_JOURNEYS; private/auth routes are noindex/no-store.

## WF-01 — homepage desktop and mobile

```text
DESKTOP
┌───────────────────────────────────────────────────────────────────────┐
│ FitConnect  Explore Gyms  Trainers  Dietitians  For Gym Owners  Login  │
├───────────────────────────────────────────────────────────────────────┤
│ Find your perfect gym.                  Rights-cleared fitness image │
│ Build your best self.                   or branded abstract artwork  │
│ [City / area / PIN_________________] [Search] [Use my location]       │
├───────────────────────────────────────────────────────────────────────┤
│ Nearby gyms [chosen area]                         [Compare selected]  │
│ [Distance] [Amenities] [Confirmed price / term] [Gym type]             │
│ [Source-labeled result] [Source-labeled result] [Result / unknowns]    │
│ Participating free trials [only actual active partner offers]        │
│ Verified trainers / dietitians [real approved profiles only]          │
│ Beginner resources / general goal journeys                           │
│ Own a gym? [Start verification]                                      │
│ Contact | Privacy | Terms | Provider attribution where required       │
└───────────────────────────────────────────────────────────────────────┘

MOBILE
[FitConnect] [Menu]
Find your perfect gym.
Build your best self.
[City / area / PIN]
[Search] [Use my location]
[Result / source / missing-price state]
[View details] [Save] [Compare]
[Partner trials only when eligible]
[Verified professionals or truthful empty state]
[Resources] [Owner CTA] [Footer]
```

Before location choice, show the task prompt and general content, not an invented Nearby list. Demo mode places a persistent synthetic-data banner above content. Search forms never call geolocation on mount. Guest save/request returns through login to the target and requires explicit final submission.

## WF-02 — discovery list/map

```text
[Location summary] [Change] [Radius] [Filters] [List / Map]
┌───────────────────────────────────┬───────────────────────────────────┐
│ Gym name / neighborhood           │ Compatible Google map             │
│ Google rating OR unknown          │ Source-matched selection          │
│ Owner-confirmed price OR unknown  │ Required map attribution visible  │
│ Known relevant amenities          │                                   │
│ [Details] [Save] [Compare]         │                                   │
│ ... bounded source result pages   │                                   │
└───────────────────────────────────┴───────────────────────────────────┘
[Coverage / partial-filter warning] [Source pagination / attribution]
```

Desktop: sidebar/filter bar plus split list/map. Mobile: filter sheet, list/map toggle and complete list equivalent. Load Maps on request; no drag-only operation. Do not show unsupported distance or fabricate a total count. Owned and external sources retain distinct pagination even when visually linked/deduplicated. Comparison tray says n/3 and rejects a fourth accessibly.

## WF-03 — gym profile and comparison

```text
[Back] Gym name [Source / partner ownership] [Save] [Compare]
[Rights-cleared owner gallery | attributed live provider section]
[Overview] [Memberships] [Facilities/equipment] [Hours] [Reviews]
Address / business contact / [Directions]
Membership: amount + duration + fees/tax status + owner confirmation date
Unknown fields: Not provided / Not confirmed
Free partner trial: offer + rules + proposed slots [Request trial]
External-only gym: directions + claim entry; no trial request action

COMPARE (up to three)
Field                   Gym A             Gym B             Gym C
Price / term / date     known/unknown     known/unknown     known/unknown
Hours / facilities      known/unknown     known/unknown     known/unknown
Ratings by source       never merged      never merged      never merged
Trial eligibility       partner status    partner status    partner status
```

Mobile detail uses stacked content and a nonobscuring request/directions action area. Comparison is the only essential horizontally scrollable data table; row headers remain identifiable. Unknown does not look like free, zero stars or confirmed absence. Provider attribution persists in every view where that content appears.

## WF-04 — request and status

```text
Request a free trial / Request a consultation
Gym or verified professional + offer/service + informational rate
[Proposed slot] [Timezone] [Duration / accepted rules]
Availability is subject to provider approval.
[Request trial / Request consultation]
             ↓ committed PENDING response
Request submitted — awaiting confirmation
Reference / proposed time / cancellation rules
[View status] [Cancel request]
History: Submitted → provider decision → completion / cancellation
```

Never show Booked/Confirmed on initial submission. Full-at-approval and expired states have a clear next action; failed email does not conceal committed status. No checkout, chat or health questionnaire. Exact local time + zone/offset is shown; ambiguous DST candidates require a choice.

## WF-05 — management and review

```text
OWNER                             PROFESSIONAL
[Authorized branch selector]      [Credential/publication status]
[Profile][Prices][Offers][Team]    [Profile][Services][Availability]
Pending trial requests            Pending consultation requests
User / offer / proposed slot      User / service / timezones
[Confirm] [Reject]                [Confirm] [Reject]
Capacity checked on confirmation  Conflict checked on confirmation
Confirmed attendees / history    Confirmed sessions / history

ADMIN
[Claims][Credentials][Listings][Reviews][Reports][Issues][Privacy][Audit]
Scoped queue → evidence/method/expiry → [Approve / Reject / Suspend]
Reason required; recent MFA; immutable audit; no self-approval
```

Do not display clinical data, private evidence or finance controls in general dashboards. Evidence links are authorized short-lived downloads, never public thumbnails. Claim approval does not imply every price/facility has been verified.

## State matrix and accessibility

| View | Loading / empty | Error / restricted / stale |
| --- | --- | --- |
| Search | Geometry-preserving skeleton; no results suggests area/radius | Provider quota/outage retry, partial source warning, ambiguous location selection |
| Profile | Skeleton; missing fields explicitly unknown | Not found/unpublished/suspended; stale provider details refresh; no false fallback |
| Compare | Selection guidance when empty | Fourth selection refused; unavailable card retains explanatory state |
| Auth/forms | Disabled duplicate submit while pending, readable labels | Field + summary errors, generic recovery, session expiry returns safely |
| Requests | No upcoming requests with relevant discovery CTA | Pending/confirmed distinct; full-at-approval, expired/canceled/rejected visible |
| Claims/credentials | Not submitted/pending/needs evidence | Rejected/expired/appeal guidance; no editing until grant/current verification |
| Admin | Scoped empty queue | Permission denial, stale-version decision conflict and audit failure rollback |

Test at 360/768/1440 px and 200% zoom. Body text ≥16 px, ≥44 px touch targets, sufficient text/boundary contrast, visible focus, semantic heading order and labels. All forms/dialogs/menus/list-map/slots work with keyboard and screen reader; focus returns after dialog dismissal, async success/error uses appropriate live regions. Do not use color alone. Maintain loading geometry to limit layout shifts and respect reduced motion. Exact WCAG/performance gates are in MVP_ACCEPTANCE.
