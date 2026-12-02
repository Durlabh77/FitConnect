# FitConnect MVP security and privacy

## M4 added controls and release limitations

Discovery is anonymous read-only. The same-origin POST proxy validates Origin/content type/body/action, passes no cookies to the API and keeps precise coordinates out of browser URLs. Manual query/filter/ID links remain shareable; user coordinates and provider facts never enter localStorage, sessionStorage, DB, analytics or ordinary logs. No-store/noindex applies to provider/proxy responses. Memory expiry and explicit clear remove temporary search data. Client aborts propagate through web/API/coalesced transport; details/photos also cancel on navigation.

Backend secret keys are API-only. Public Maps key/map ID require a separate enable flag, approved API/referrer restrictions and app-specific web env. Disabled configuration returns truthful safe 503s. Google CSP origins are enabled only with the map flag; scripts/styles retain response nonces, third-party frames/workers are allowlisted and only required map inline style attributes are allowed. Optional Googleusercontent photo requests have no referrer and remain user-triggered. There is no third-party map renderer or analytics.

Zod validates all input/upstream DTOs, bounded field masks/IDs/photo references prevent arbitrary provider calls and safe URL handling excludes scripts/credential URLs. Strict output serializers discard unrequested provider fields. Timeout, bounded jitter retry, concurrency/minute limits, Retry-After and a failure circuit constrain anonymous spend; operation aggregate counters contain no payload. Controls are per process; shared limits, ingress query redaction and trusted proxy/client budgets must be reviewed before scaling/public use. Provider account restrictions, costs, actual SDK/CSP behavior and final Indian privacy/processor notice remain unverified activation/release gates, not inferred from offline tests. Current privacy/terms drafts now explain Google transfer, temporary memory, optional map/photo requests and Google policy links. Authentication/owner writes remain deferred.

Engineering specification, not legal certification. No application controls are implemented in M1. See [architecture](ARCHITECTURE.md), [API](API.md), [data](DATABASE.md), [provider gates](INTEGRATIONS.md) and [acceptance](MVP_ACCEPTANCE.md).

M2 implementation scope: validated per-app configuration, strict public DTOs, generic centralized errors, request-ID/route-only logging, exact-origin CORS, Helmet/script nonces, bounded payloads and DB timeouts, per-process IP rate limiting and reusable Zod request validation. `/dev/diagnostics` and `/resources/system-status` require APP_ENV local/test; both are server-denied in staging/production, independently of whether the footer link is visible. Production defaults disable diagnostics if APP_ENV is absent. Account forms are disabled previews and no passwords/sessions are collected. Authentication, CSRF for future mutations, distributed abuse controls and private-resource authorization remain later milestones; this foundation does not establish marketplace release readiness. See [M2 report](M2_REPORT.md) for verification evidence and limitations.

## Data boundaries and threat model

M3 adds only anonymous synthetic reads. API fixtures and web sample rendering are local/test-only, independently gated; production API runtime without APP_ENV now defaults to production validation. No sessions, uploads or mutations are introduced. Precise browser location is requested only on click and discarded; permissions policy now permits first-party geolocation while camera/microphone remain denied. URL state contains manual location text, filter values and synthetic IDs only; safe route logging excludes arbitrary queries/IDs. Frontend errors do not expose raw API/provider/SQL responses. Native modal focus, contrast and labeled controls are regression-tested. Privacy/terms pages describe current preview behavior and are marked drafts, not a claim of legal certification or a final release notice.

Application high-sensitivity data: credentials/session tokens, private identity/contact, ownership/credential evidence, booking narratives, precise user location and export artifacts. This is an internal risk classification, not a claim of a statutory special data category. Public gym business facts/professional bios are separate from private IDs/home contact.

| Threat | Required control | Verification |
| --- | --- | --- |
| Credential stuffing/enumeration/session theft | Argon2id, generic recovery, throttles, secure rotated/revocable cookies, admin MFA | Login/reset/CSRF/cookie/revocation tests |
| IDOR/branch takeover/mass assignment | Active actor + role + target grant + state; allowlisted writes/DTOs; FK scope | Cross-account/branch/professional tests for every protected route |
| False ownership/qualifications | Independent evidence/issuer method, no self-approval, expiry and audit | Reviewer workflow, scoped evidence and suspension tests |
| Double confirmation/capacity abuse | DB locks/counter/exclusion, idempotency/version and state guards | Real PostgreSQL concurrent approval/cancel tests |
| Provider abuse/data-rights leak | Restricted credentials, quotas, field masks, transient external content | Adapter/mask/attribution/persistence/log tests + approved live check |
| Private evidence or exact-location exposure | Data minimization, redaction, quarantine/scan, signed scoped downloads | Log/bundle checks, unauthorized/expired upload-download denial |
| Injection/XSS/CSRF/SSRF | Zod, parameterized SQL, escaped text/JSON-LD, CSP, Origin/CSRF and outbound allowlist | Malicious input/header/origin/URL tests |
| Backup or support misuse | Least privilege, protected audit, deletion tombstones and restore discipline | Permission review, retention jobs and restore drill |

## Identity, sessions and authorization

Argon2id with per-password salt and benchmarked maintained security parameters; 12–128-character passphrases, Unicode/paste allowed, no silent trim/truncation or arbitrary composition rules. Bound input to prevent resource exhaustion. Verification/reset tokens are random, purpose-bound, hashed, expiring and single-use atomically. Recovery request returns generic 202; reset revokes sessions and does not auto-elevate login. Do not send raw passwords to third-party services or logs.

Opaque ≥256-bit session token; keyed digest in DB; API-host HttpOnly/Secure/SameSite=Lax/Path=/ cookie, `__Host-` prefix and no Domain on HTTPS staging/production. Local name/settings differ. User idle 60 minutes/absolute seven days; admin idle 15 minutes/absolute 12 hours; sensitive admin write requires MFA/reauth within ten minutes. Rotate after authentication/elevation, revoke on logout/reset/suspension, expose own session list/revoke, clear private Query caches. No auth token in localStorage.

Synchronizer CSRF tokens bind short-lived preauth and authenticated sessions; exact Origin checks on browser mutations, restrictive Fetch Metadata where supported. Login/register/reset are protected too. Allowlisted CORS with credentials, no wildcard/reflected origins. Approved frontend/API origins use same-site domains or a reviewed proxy; do not loosen cookies for arbitrary preview hosts.

Admin MFA is mandatory: encrypted TOTP secret, replay-safe timestep, hashed single-use recovery codes and audited enrollment/recovery. Admin bootstrap is guarded local procedure, never public role selection. Named permissions separate claims, credentials, listing moderation, booking issues, privacy, audit and access grants. An admin cannot self-approve own claim/credential. Support does not automatically receive evidence/other users' full private details. Sensitive actions and audit/history/outbox commit together; audit failure rolls back action.

Every route/service checks current session/account, permission, resource relationship and state. Claim submission grants nothing. Only active branch grants edit that branch. Professional approval requires assigned service, current qualification and publication eligibility. Revocation/suspension affects the next operation. Concealed cross-account IDs use safe 404 without revealing existence.

## Browser, API, logging and infrastructure

Security headers: CSP with reviewed sources/nonces and Google-specific sources only when enabled; frame-ancestors none, nosniff, restrictive referrer and Permissions-Policy, HSTS after HTTPS rollout. Allow geolocation only for the intended explicit first-party action; camera/microphone disabled in MVP. Escape reviews/bios/form input; no raw user HTML/unsanitized markdown/SVG. JSON-LD must escape closing-script injection.

Provider/media/redirect URLs are built from allowlisted origins and validated IDs, not arbitrary user URLs. Deny SSRF/private-network/metadata access, open redirects and remote-media ingestion. Set payload/file/query/time limits, request IDs, DB pool/query timeouts and bounded retries. Trust only configured reverse-proxy hops; do not blindly trust forwarded addresses.

Proposed starting abuse limits: login five failures/account/15 min and 30/IP/15 min; recovery three/account/hour and 20/IP/hour; anonymous provider search 30/IP/min plus global provider budget; booking mutations ten/user/min; upload intents ten/user/hour. Tune using shared-NAT fairness; use progressive delays rather than permanent attacker-triggered account locks. Distributed limiter required before multiple API instances. Quotas/rate limits supplement approval of actual provider spend.

Structured logs retain time, safe request ID, route template, result code, duration and minimal pseudonymous actor reference when needed. **Never log** passwords, cookies, reset/verification tokens, full sensitive query strings, exact coordinates, evidence, private narratives, API keys or signed URLs. Redact before ingestion at gateway/reverse proxy/API/APM, not only at UI. GET coordinate routes require this check before live activation. Disable session replay on auth/evidence/account/request/privacy forms. Test mail delivery is a private mailbox, not token-bearing console output.

TLS on nonlocal boundaries and validated DB TLS; encrypted disks/backups/objects; separate migration/runtime credentials. Application authenticated encryption protects TOTP and unavoidable sensitive identifiers/narratives, with versioned keys/nonce/authenticated context from an approved secret mechanism. Test key rotation. Use reviewed crypto libraries, never custom cryptography or claims of end-to-end encryption.

## Upload and verification workflow

Only ownership/credential evidence and owner marketing photos are upload scope. Quarantine opaque generated object keys; bind intent to uploader + typed parent; size ≤5 MiB initially; sniff JPEG/PNG/WebP/PDF rather than trusting extension/MIME header; reject HTML/SVG/executables/archives initially. Check checksum/scan outcome, strip image EXIF, create sanitized public derivatives only with publishing rights. PDFs remain private download-only. Mock scanner/local storage are dev/test only; real evidence cannot enter production without working scanning/private storage.

Finalize rechecks object/owner/parent/size/type/scan; failures remain invisible and expire. Authorize every signed download against current parent scope; proposed download TTL five minutes; do not store/log signed URLs or expose bucket keys/listings. Keep evidence and public marketing media in separate scopes/buckets. Record source/license/consent; no raw provider photo copy into owned storage.

Reviewers document business-control method or credential issuer/type/validity. Alternatives to excessive ID collection are required; no universal Aadhaar demand. Platform badge describes the actual review, not an unsupported licensing claim. Raw evidence retention is limited; retain minimum verification facts separately. Appeals/conflicting claims require independent review, explicit history and reasoned decisions.

## Privacy, requests and future nutrition

Adults 18+ attest at account creation; underage applicants cannot proceed with requests or evidence collection. Anonymous discovery does not require date of birth, exact home address or ID. No guardian/minor onboarding in MVP. No health/diet questionnaire, clinical notes, chat or recordings; optional booking-issue information is minimized/private, not public marketing content.

Provide clear notices, own data correction/export/deletion request status and privacy/grievance contact. Basic service acknowledgment is not blanket marketing consent; optional marketing is off and not needed for transactional notices. Export/deletion require recent reauth and real asynchronous work covering current domains and processors, not dummy success responses. Exports contain own records plus permitted source references, not other people's private evidence or restricted provider datasets. Downloads expire and are audited.

Deletion immediately revokes sessions/privileges, cancels eligible future requests/commitments with capacity-safe transitions and notifies affected provider/user as appropriate. Purge eligible contact/evidence/content, pseudonymize retained minimal history only when justified and explain exceptions. Do not allow deletion to orphan an allocation, erase audit evidence indiscriminately or expose a second user's data. Restore replays deletion tombstones before opening traffic.

Future nutrition requires a separate approved scope, purpose-specific sensitive-data consent/minimization, validated/licensed ingredient data, familiar Indian preferences, clear estimated values and uncertainty, no diagnosis/prescription/crash dieting, and qualified dietitian review. Do not build or collect it under this MVP's professional booking permission.

## Proposed retention and Indian obligations

These are engineering defaults, subject to a current legal-reviewed operative-obligation register before launch; not unsupported statutory timelines. Consult [MeitY's framework](https://www.meity.gov.in/data-protection-framework), the [government DPDP announcement](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014) and current Gazette commencement notifications. Do not assume every provision commenced on publication. Record applicable notice/consent/rights/grievance/nomination, processor, security/breach, transfer/localization and any designation obligations with dates, owners and evidence.

Separately review operative [CERT-In Directions](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf) and official clarifications. Plan for applicable six-hour incident reporting, synchronized clocks, contact ownership and rolling 180-day ICT logs in India, subject to confirmed current applicability. Do not replace distinct Indian triggers with a generic GDPR 72-hour assumption. Review qualification/advertising/consumer obligations and processor regions as launch gates; no blanket legal compliance claim.

| Data | Proposed duration / purpose | Purge / exception |
| --- | --- | --- |
| Exact search coordinates / provider content | Request/current visible UI lifetime only by default | No durable logs/cache/index; identifier exceptions only per reviewed terms |
| Preauth / verification / reset tokens | Preauth ≤30 min; verification ≤24 h; reset ≤30 min | Single-use/expiry, short operational digest cleanup |
| Account profile | Active service lifetime; eligible purge target ≤30 days after verified deletion | Immediate revocation, clear minimal history exceptions |
| Trial/consultation personal records | Active case plus proposed 12 months after last service activity | Minimize/anonymize after expiry; justified dispute hold only |
| Raw claim/credential evidence | Proposed 90 days after final decision | Minimum review fact/method/date/expiry separately retained; reviewed appeal extension |
| Abandoned upload / failed scan | Incomplete ≤24 h; failed quarantine ≤7 days if review needed | No visibility; lifecycle/orphan deletion |
| Export artifact | ≤24 h, signed access five minutes | Reauth + private expiry/deletion |
| Minimal outbox delivery metadata | Proposed 30 days after successful processing | No sensitive bodies; retry/dead-letter exceptions explicitly reviewed |
| Ordinary nonsecurity traces | ≤14 days | Security/ICT obligations apply separately, no confidential payloads |
| ICT security logs | Design for applicable rolling ≥180 days in India | Restricted minimal fields; legal-reviewed current duty |
| Audit / verification decision facts | Proposed two years subject to justified obligations | Append-only while retained; minimized subjects, documented holds |
| Backups | Proposed rolling ≤35 days | Encrypted, restricted restore and tombstone replay |

Holds must be narrowly justified, time-bounded and reviewed. Rights processing target is ≤30 days as a product objective, adjusted if an applicable obligation requires sooner; do not present it as a universal legal deadline. Processor deletion/export responsibilities and notices must be verified before real users.

## Operations and release evidence

Secrets come from ignored local files or approved secret manager; root inventory is not a shared web runtime file. Fail closed on default credentials/mock production providers. Separate app keys/scopes, rotate after compromise and never download production datasets for testing. Protect hash/token/evidence fields with serializer allowlists.

Incident runbook: detect and preserve minimal evidence → contain sessions/keys/feature flags → engage designated security/privacy owner → evaluate each reporting clock → authorized notifications → recover/reconcile bookings/deletions → document fixes. No third-party messages are sent by this planning iteration. Backups/restore must demonstrate proposed RPO ≤24 h/RTO ≤4 h and prevent duplicated notifications after recovery.

M9 requires no unresolved critical/high findings, manual access review, dependency/secret/bundle checks, private upload and retention evidence, legal/provider register, accessibility/SEO review, incident tabletop/restore drill and explicit staging target/artifact/cost approval. Blocked live-provider/mail/storage/scanner checks are release blockers. Production deployment always requires separate approval.
