# FitConnect MVP integrations and external prerequisites

## M4 implemented adapter and activation runbook — 1 December 2026

The Google Places API (New), Geocoding and lazy Maps JavaScript adapters are implemented. Automated verification uses an injected synthetic HTTP transport (`source: TEST`) and a visibly labeled first-party test map; the SDK lifecycle also has a local API double. None verifies Google's live response, real map rendering, restrictions, actual charges or licensing approval. G1–G6 below remain BLOCKED. No live Google service requests, key activation or account changes were performed.

### Configuration after explicit owner approval

1. Approve a project/account, billing responsibility, intended India/other billing jurisdiction, budget, API quotas, allowed origins, server deployment and a bounded live smoke. Budget alerts alone are not hard spend caps. Configure provider quotas as well as the application limits.
2. In that approved project enable **Places API (New)**, **Geocoding API** and **Maps JavaScript API**. Create a JavaScript map ID supporting advanced markers. Review applicable terms and the operator's privacy/support details before public traffic.
3. Create a server Places credential restricted to Places API (New) and approved server egress IPs where supported. Use a separate Geocoding credential restricted to Geocoding/server egress, or intentionally allow both APIs on the server credential. Never use the browser key on the server or put a server key in a VITE variable.
4. Set `GOOGLE_PLACES_API_KEY` and optional `GOOGLE_GEOCODING_API_KEY` in ignored `apps/api/.env` (deployment: secret manager). Only after authorization set `ENABLE_LIVE_PROVIDER_CALLS=true`. Missing keys with this flag fail startup; disabled integration returns typed 503 with no demo fallback. Defaults: `PLACES_TIMEOUT_MS=4000`, `PLACES_REQUESTS_PER_MINUTE=30`.
5. Create a separate public browser key restricted by HTTP referrers to the exact approved development/staging/production origins and by API to Maps JavaScript. Store it in **apps/web/.env**, not the backend: `VITE_GOOGLE_MAPS_BROWSER_KEY`, `VITE_GOOGLE_MAPS_MAP_ID`. Set `DISCOVERY_MODE=google`. Enable `ENABLE_LIVE_MAPS=true` only after paid map use is approved. This key is intentionally visible in `/resources/maps-config` when enabled; its protection is restrictions, never secrecy. `MAPS_TEST_ADAPTER_ENABLED` must remain false outside isolated tests.
6. Restart both processes/build the approved artifact. API prefix is the existing `/api`, not new `/api/v1` business aliases. Validate exact live requests/masks/attribution, a manual area choice, explicit geolocation, radii, card/map synchronization, details/photo credits and comparison with a small preapproved request cap. Record timestamp/place IDs, masked key restriction evidence, quota/billing usage and screenshots without precise user location. Do not enable real traffic until those checks pass.

Existing private env files are preserved. Absent DISCOVERY_MODE defaults to demo only in local/test to preserve M3; new examples explicitly select google. Select `/gyms?mode=google&q=Rewari` to inspect the configuration-error path now, or `/gyms?mode=demo&q=Bengaluru` for the separate local-only synthetic preview. Staging/production reject demo configuration and do not mount fixture APIs. No automatic substitution occurs after a provider error.

### Exact implemented operation inventory

Current official references checked on 1 December 2026: [Nearby](https://developers.google.com/maps/documentation/places/web-service/nearby-search), [Text](https://developers.google.com/maps/documentation/places/web-service/text-search), [Details](https://developers.google.com/maps/documentation/places/web-service/place-details), [field selection](https://developers.google.com/maps/documentation/places/web-service/choose-fields), [types](https://developers.google.com/maps/documentation/places/web-service/place-types), [Geocoding](https://developers.google.com/maps/documentation/geocoding/guides-v3/requests-geocoding), [photos](https://developers.google.com/maps/documentation/places/web-service/place-photos), [pricing](https://developers.google.com/maps/billing-and-pricing/pricing).

| Operation | Request / mask | Billing / result boundary |
| --- | --- | --- |
| Nearby | POST `/v1/places:searchNearby`; includedTypes gym + fitness_center, rankPreference DISTANCE, maxResultCount 20, locationRestriction.circle | Nearby Search Enterprise because rating/open-now fields are requested. Single response, no invented page token. App radii 2/5/10/15/20 km, below documented 50 km cap. |
| Text | POST `/v1/places:searchText`; textQuery `gyms {query}`, includedType gym, strictTypeFiltering true, pageSize 20, regionCode IN, optional circle bias, explicit pageToken | Text Search Enterprise. User-requested paging only; preserve query/bias/radius across continuation. UI at most three pages. Provider may return fewer; no claim of exhaustive coverage. Bias is not a strict radius restriction. |
| Details | GET `/v1/places/{id}`; unprefixed detail mask | Place Details Enterprise for rating/phone/website fields. Fetch on selected place/explicit comparison; no background gallery. Returned identity/type must agree with request. |
| Manual geocoding | GET `/maps/api/geocode/json`; address, components country:IN, region in, language en | Geocoding billed separately. Keep only India candidates, show ambiguity and approximate area centers; user chooses before Nearby. No fabricated centroids. |
| Photo media | GET `/v1/{recent-photo-name}/media?maxWidthPx=1200&skipHttpRedirect=true` | Photo SKU separately; explicit action only. Return validated Googleusercontent URL; display required author credits. No media proxy/storage or reviews. |
| Map | Maps JavaScript quarterly channel, lazy `importLibrary('maps'/'marker')`, advanced markers and configured map ID | Dynamic Maps billing separate from Places. Explicit Load map view; one map per mounted view, marker updates without reconstructing it; no auto-refresh on drag/zoom. Never use third-party tiles for Google results. |

Exact card mask `SEARCH_FIELDS`:

```text
id,displayName,formattedAddress,location,types,businessStatus,googleMapsUri,rating,userRatingCount,currentOpeningHours.openNow,attributions
```

Nearby prefixes each path with `places.`. Text uses that mask plus `nextPageToken`. Detail uses unprefixed card fields plus `regularOpeningHours.weekdayDescriptions,currentOpeningHours.weekdayDescriptions,nationalPhoneNumber,websiteUri,photos.name,photos.authorAttributions`. No wildcard, review text or search-photo field is requested. Search masks are deliberately lighter than details but are **not cheapest-tier searches**. Actual India/account prices and field-to-SKU mapping must be rechecked at activation; no numeric cost is promised.

### Runtime safeguards and data handling

Default total provider deadline four seconds, at most one jittered retry for network/503 failures if time remains; no timeout/auth/429 retry. Honor bounded Retry-After by pausing subsequent requests, per-minute upstream call budget (retries count), six in-flight HTTP calls maximum and circuit opening after five transient failures for 30 seconds. The default per-API-client discovery limiter is 30/minute, within the existing global 120/minute limiter. Limits/circuits/counters are per process; multiple instances require a shared limiter and global cost control. SSR proxy clients currently share the API-side budget. Production load testing and trusted-client budget design remain release gates. Logs contain operation and aggregate request/retry/failure counters, not URLs, text, credentials, payloads or coordinates.

Requests cancel when consumers disconnect; identical active calls coalesce with cancellation reference counting. Settled responses are never cached server-side. Browser data stays in component/context memory, clears after five minutes, reload or Clear search; no localStorage/sessionStorage/Query persistence/service worker. Coordinates are sent in a same-origin POST body to the SSR proxy and in backend-to-backend requests, never navigation URLs. Provider responses and proxy routes are no-store/noindex. Place IDs alone may appear in links. Directions omit the user's origin.

Separate API-validated partner facts remain a distinct object; the default repository returns no records because M5 has not introduced an owned catalog. Matching is ID-exact, deduplicated and accepts only published/ownership-verified facts. No provider content, user coordinates or new place IDs are persisted in M4. No schema change, bulk import or PostGIS search over Google data.

Google-sourced list/detail/comparison shows the official Google Maps attribution asset plus any third-party/author credits, source links and retrieval time. Test data never uses the Google logo. The Google SDK supplies map branding. Review [policy](https://developers.google.com/maps/documentation/places/web-service/policies), [service terms](https://cloud.google.com/maps-platform/terms/maps-service-terms), [SDK loading](https://developers.google.com/maps/documentation/javascript/load-maps-js-api) and [CSP](https://developers.google.com/maps/documentation/javascript/content-security-policy) again at activation. This runbook is engineering guidance, not legal certification.

Status: **no Google setup, credentials, billing or paid use approved**. M1 makes no live provider calls and provisions no accounts. [Plan](../PLANS.md), [API](API.md), [architecture](ARCHITECTURE.md) and [security](SECURITY.md) govern implementation.

## Google activation gates

M3 implementation is a separate local/test-only `DemoDiscoveryProvider` object (`demoProvider`) behind `/api/demo/gyms` and generic `DiscoveryProvider<T>` search/detail interfaces. It uses no Google key, paid endpoint, live map, geocoder or database fixtures. No provider ID is fabricated. A replaceable map component renders only an explicitly non-live placeholder with list links. Synthetic professional profiles are unverified samples. The sources for locally served illustrative photos are recorded in [ASSETS](ASSETS.md); no external image requests occur during browsing. These previews satisfy no live gate below.

| Gate | Prerequisite / evidence | Current state |
| --- | --- | --- |
| G1 | Product owner approves account/project, billing responsibility and paid API use | BLOCKED — not approved |
| G2 | Places API (New), Maps JavaScript API and Geocoding API enabled on approved project | BLOCKED — no setup |
| G3 | Separate restricted browser map and server service keys, allowed origins/API restrictions and appropriate server restrictions | BLOCKED — no credentials supplied; never paste keys into docs/chat |
| G4 | Approved cost ceiling, quotas, rate limits, request masks and billing-tier inventory | BLOCKED — no spend authorization |
| G5 | Terms/privacy/attribution/photo/storage policy review for actual billing jurisdiction and use | Pending live activation review |
| G6 | Approved bounded live smoke test verifies real nearby/text/details/geocoding/map and source labels | BLOCKED until G1–G5 |

Credentials belong in ignored app-specific env or host secret manager, not examples/source/logs. Browser map key is intentionally public but origin/API restricted; Places/Geocoding server keys never enter VITE_* variables/web bundles. Follow [Google key security guidance](https://developers.google.com/maps/api-security-best-practices). Budget alerts are not hard spend caps; quotas, application request budgets and abuse controls must limit requests.

## PlacesProvider contract and implementations

Public interface operations: `resolveLocation(query)`, `nearbySearch(center,radius,filters,page)`, `textSearch(query,location,filters,page)` and `placeDetails(providerId,detailLevel)`. Results contain typed references, requested facts, attribution/source links, fetched time, filter capabilities, source page/coverage, mode LIVE/DEMO and typed errors. No arbitrary upstream URL or client-supplied field mask is allowed.

`GooglePlacesProvider` implements documented operations in apps/api. A dedicated maps UI adapter renders approved Google results on Google Maps. `DemoPlacesProvider` uses clearly synthetic fixtures, supports deterministic empty/error/ambiguous-location states and is selected explicitly for local/test only. Provider failure never switches silently to demo. Production/staging release acceptance rejects synthetic provider mode, and CI can stub HTTP without claiming real integration works.

| Operation | Upstream endpoint | Selection / policy |
| --- | --- | --- |
| Nearby Search (New) | `POST https://places.googleapis.com/v1/places:searchNearby` | Included gym types and circle/radius; explicit field mask; source-bounded results, no invented continuation pages |
| Text Search (New) | `POST https://places.googleapis.com/v1/places:searchText` | Bounded text query + approved gym type/location controls; explicit mask; preserve permitted page-token semantics |
| Place Details (New) | `GET https://places.googleapis.com/v1/places/{placeId}` | Server-validated ID, exact detail mask; details fetched only on interaction |
| Manual resolution | `GET https://maps.googleapis.com/maps/api/geocode/json` | India city/area/PIN candidates, minimum parsing; ambiguity requires user selection; transient location |
| Map display | Google Maps JavaScript API | Browser-restricted key, lazy map, mandatory attribution; list remains usable |

Authoritative references: [Nearby Search](https://developers.google.com/maps/documentation/places/web-service/nearby-search), [Text Search](https://developers.google.com/maps/documentation/places/web-service/text-search), [Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details), [Geocoding](https://developers.google.com/maps/documentation/geocoding/requests-geocoding) and [Maps JavaScript](https://developers.google.com/maps/documentation/javascript/overview). Recheck method/field/paging/type support against the current docs during M4; do not substitute Places Legacy endpoints or scrape maps.

## Field masks and cost-aware behavior

Server-owned initial mask groups, validated in adapter tests against the operation's documented support:

- Search card/map group: `id`, `displayName`, `formattedAddress`, `location`, `types`, `businessStatus`, `googleMapsUri`, `rating`, `userRatingCount`, `attributions`, with `places.` prefix for search results. Ratings are included because they are a product requirement; record their billing tier explicitly instead of claiming every field is cheapest.
- Text Search also requests its supported continuation metadata when paging. Nearby cannot fabricate more results by treating Text Search's pagination as universal.
- Detail base: card fields plus `regularOpeningHours`/`currentOpeningHours`, `nationalPhoneNumber` and `websiteUri` when actually displayed. Fetch only the selected detail group's fields.
- Photos/reviews: opt-in detail group, loaded on view where supported with required author/source credits and original links. No photo/review bulk ingestion, provider-image proxy cache or automatic gallery prefetch.

Never use wildcard masks in production. Record exact masks, supported type values and price tiers in M4 evidence; resolve changes in official field support before enabling live use. No numeric price estimate is asserted in these documents. Live per-operation price and budget approval are G4 deliverables.

Search is explicit submit; do not send requests per keystroke or automatically on homepage load, map drag, small zoom changes or every filter toggle. Apply client query dedupe/cancel, server in-flight dedupe and a capped provider-call plan without persistent restricted-content caching. Debounce any approved suggestion UI; discard stale responses by request ID/cancellation. Field-filter changes that can use the current bounded response must disclose partial coverage rather than triggering unbounded searches.

Proposed timeout 4 seconds; at most one bounded jitter retry for safe transient read failures if within total request deadline, no retry storm on 429. Honor provider Retry-After, circuit-break repeated failures and return typed timeout/quota/config errors. Limit concurrency and per-IP/user/provider budgets; constrain radius ≤50 km. Provider page size respects current operation limits and can be smaller than the app's owned page. No automatic pagination through every page or background area enumeration.

## Data/display/retention matrix

Review the current [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies), [Maps service terms](https://cloud.google.com/maps-platform/terms/maps-service-terms) and applicable Geocoding terms before live activation. The following conservative application defaults are design decisions, not a claim of additional license rights.

| Data / source | Persistence default | Display / boundary |
| --- | --- | --- |
| Permitted provider place ID | External-reference table, checked/refreshed as provider requires | Typed identifier for current requests, favorites/claims/validated linkage |
| Provider name/address/coordinates/hours/rating/contact/types | Request memory and current visible UI only; no-store | Required provider attribution; no owned-field import, indexed copy or durable query cache |
| Provider photos/reviews/author data | Current permitted display only, no durable media storage or URL logs | Full required source/author attribution and original-source access; lazy fetch |
| Manual geocoding result/user exact location | Ephemeral chosen search center | No logs/analytics/browser history/index/owned PostGIS entry |
| Independent partner address/coordinates/catalog/prices | Owned relational tables with provenance | Source/field confirmation date and clear unknowns; licensed map display |
| Owner images | Rights record + scanned original/private storage and approved derivative | Public derivative only; never represent stock/generated imagery as verified premises |
| Error/usage metrics | Redacted route/code/count/duration only | No provider payload, private key, exact coordinate query or signed URL |

No durable caching exception is assumed beyond expressly permitted identifiers. Any future allowed exception requires a field-specific term reference, purpose, TTL and deletion test before implementation. Do not globally assume all place content is cacheable for 30 days.

Google place content displayed on a map uses the compatible Google map and required attribution; list/detail/compare also preserve required non-map branding/source credits. Other-provider tiles are not an automatic substitute. External content is excluded from partner SSR caches, SSG, sitemap and indexed location pages. List/map accessibility and a non-map path remain mandatory.

Owned radius uses independently maintained PostGIS points. External radius/ranking follows supported provider controls; if numeric external distance is unsupported/not approved, show unknown and explain coverage rather than run restricted provider coordinates through an owned geographic index or invent driving distance. No claims of exhaustiveness from a ranked sample. Source-specific ratings remain separate from FitConnect review aggregates.

## Other MVP providers

| Integration | Development / test | Production prerequisite |
| --- | --- | --- |
| PostgreSQL/PostGIS | Local Docker or isolated direct instance, real SQL tests | Approved managed host with PostGIS/btree_gist, TLS, least-privilege roles, backups/restore and region review |
| Transactional email | Private local test mailbox, never token-bearing stdout/application logs | Approved SMTP provider/account, verified sender/domain, TLS, rate/retry/bounce handling and processor terms |
| Evidence/photo storage | Local private directory resolved relative to apps/api | Approved S3-compatible private bucket, public derivative separation, CORS/size/type controls and lifecycle purge |
| Upload scanning | Explicit mock scanner for known synthetic test files only | Approved real scanner/availability/error handling before real credential/ownership documents |
| Frontend/API/worker hosting | Local build/dev services | Concrete M9 target/domain/region/cost/artifact proposal and explicit account/deployment approval |
| Shared rate-limit store | Single-instance local counters allowed | Distributed limiter required before multiple API replicas; Redis candidate via approved configuration |

Provider selection/account configuration is a user-reviewed gate, not authorization to purchase/provision. M9 must identify actual vendors/regions, data flows/subprocessors, retention and operational owners. Missing production dependencies remain release blockers.

## Mocking and live acceptance evidence

Demo fixtures use synthetic names and IDs and a persistent DEMO banner/noindex; synthetic numeric data is explicitly test-only and never passed off as actual gym membership/rating/availability. Adapter stubs test request URLs/masks/timeout/429/partial data/attribution independently of live smoke tests. Test transport recording must remove keys, exact user locations and restricted payloads from retained reports.

M4 live evidence records approved test scope/budget, time, operation, source and safe request outcome, plus manual attribution/map/detail validation; never credentials or bulk captured provider responses. A successful HTTP mock is not live verification. M9 repeats necessary approved live checks in staging. No Google setup is currently approved, so these gates remain blocked until an explicit change.

Chat/video/payment/AI/food/analytics integrations are deferred. Future nutrition needs licensed/validated food sources, consent/minimization and qualified review, without diagnosis or prescription claims. No corresponding SDKs, credentials, accounts or data collections are part of this MVP.
