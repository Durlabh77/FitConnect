# FitConnect security, privacy and safety design

Proposed controls · 13 November 2026. This is an engineering plan and launch checklist, not a certification or legal opinion. No security controls have been implemented/tested during P0. Read [architecture](../../docs/ARCHITECTURE.md), [database](DATABASE.md), [API](API.md) and [milestone gates](../../PLANS.md).

## Data and trust boundaries

Treat credentials/sessions, dietary/allergy answers, plan history, private messages, precise user coordinates, verification evidence and financial references as high-sensitivity application data. This internal classification does not assert that India's DPDP framework defines a separate statutory sensitive-data category. Public partner business details and user-authorized professional bios are a different boundary from home/contact details or evidence.

Trust transitions: browser → SSR/API; API → database; API/worker → external processor; public media → private evidence; user → owner/professional; participant → private conversation; admin → scoped evidence or finance; local fixtures → staging/production. Each transition requires an explicit serializer, validation, authorization and retention policy. UUID secrecy, frontend navigation guards and hidden admin menus are not security controls.

## Primary threats and mandatory mitigations

| Threat | Controls | Required evidence |
| --- | --- | --- |
| Credential stuffing/enumeration/session theft | Argon2id, generic recovery, throttling, secure cookies, expiration/rotation/revocation, admin MFA | Auth integration and browser-cookie/CSRF tests, reset/logout invalidation |
| Cross-user/branch access or privilege escalation | Role + active resource grants, field allowlists, ownership composite FKs, no self-approval | Negative object-access/mass-assignment tests per endpoint and socket event |
| False owner/professional credential | Independent evidence/issuer check, expiry/reverification, explicit badge scope, manual conflict/appeal | Reviewer checklist, permission tests, decision audit and expiry job tests |
| Double booking/inventory abuse | Exclusion constraint, row locks, bounded holds, idempotency and version checks | Real PostgreSQL races and cancellation/payment edge tests |
| Private-message monitoring/leakage | Participant grants each operation, encrypted content, no generic admin transcript, consented report excerpt only | Revoke-on-existing-socket tests, log/preview checks, report evidence permissions |
| Location stalking or sensitive plan inference | Explicit location action, ephemeral precise coordinates, private profiles/plans, scoped sharing, block/report | Browser permission behavior, cross-client tests, analytics/log inspection |
| SQL/XSS/CSRF/SSRF injection | Parameterized SQL, Zod allowlists, escaped text/JSON-LD, CSP, CSRF + Origin checks, outbound URL restrictions | Injection/origin tests, header inspection, upload/provider URL tests |
| Malicious files or exposed evidence | Quarantine, sniffed MIME/size allowlist, malware scan, private keys/buckets, signed access, EXIF stripping | Unscanned/polyglot/oversized file denial, expired/cross-user download tests |
| Forged/replayed payment events or payout errors | Raw-body HMAC, unique event inbox, idempotent state machine/ledger, reconciliation and finance permissions | Tamper/reorder/duplicate/late capture/refund and ledger balance tests |
| Dependency/config/secret compromise | Maintained pinned stable versions, isolated secrets, lockfile checks, scoped keys, patch review | CI scans, bundle/secret inspection, configuration fail-closed tests |
| Unsafe nutrition or invented claims | Adult opt-in, validated licensed data, estimate coverage, conservative templates, qualified review | Source/portion/allergen/safety fixtures and human reviewer signoff |
| Backup/retention leakage | Encrypted backups, role isolation, deletion ledger, restore/purge drill and processor inventory | Restore/redelete evidence, TTL job tests, retention and access reports |

## Identity and access implementation requirements

Use Argon2id with a benchmarked cost at least consistent with maintained security guidance, per-password salt and bounded input length. Permit long passphrases (proposed 12–128 characters), Unicode and password-manager paste; avoid arbitrary composition rules. Do not trim or silently truncate passwords. Review compromised-password screening without sending raw passwords to third parties. Never log password/token/body values. Authentication errors remain generic, including timing-sensitive recovery behavior where practical.

Sessions: ≥256 bits cryptographic randomness; keyed digest in DB, bearer only in API-host cookie; HttpOnly/Secure/SameSite=Lax/Path=/ and `__Host-` prefix in production. Local cookie name/settings are distinct. Proposed user idle timeout 60 minutes, absolute duration 7 days; admins 15-minute idle and ≤12-hour absolute, sensitive writes require reauthentication/MFA within 10 minutes. Rotation after login/elevation, revoke on logout/reset/account suspension, and session list/revoke UI. No passwords/JWTs/sensitive DTOs in localStorage. Preauth CSRF sessions are shorter-lived and limited.

MFA mandatory for admins: encrypted TOTP secret, single-use hashed recovery codes, replay-safe timestep tracking, audited enrollment/reset and independent recovery process. Destructive permission/finance changes require scoped access and recent authentication. Do not let an owner/professional application or a client-supplied role flag grant admin. Runtime DB role cannot alter schema, access plaintext keys or rewrite audit/ledger history.

Every service checks actor/session validity, account status, named role/capability, resource relationship and operation state. An owner needs an active branch grant; a professional needs own service/booking and current verification to accept work; a dietitian needs a sharing grant to read private plans. Query repositories apply scope before returning data. Revoked credentials/grants affect the next REST/socket/worker operation and trigger disconnection/notifications where relevant. Deny safely concealed cross-account IDs with 404 without revealing existence.

## Browser/API and infrastructure controls

- CSRF synchronizer token bound to preauth/authenticated session for all unsafe browser mutations; validate exact Origin and reject inappropriate Fetch Metadata where supported. SameSite alone is insufficient. Search read-only POSTs and signed webhooks have documented exceptions, not a blanket bypass.
- CORS lists exact approved web/staging origins with credentials; reject untrusted/null origins as appropriate, avoid reflected origins and wildcard subdomains. Socket.IO validates handshake Origin and per-event session/proof. Same-site production origins avoid weakening cookie policy for previews.
- Security headers: CSP with reviewed script/style/media/connect sources and nonce/hash for needed inline SSR; `frame-ancestors 'none'`, nosniff, strict referrer policy, HSTS after HTTPS rollout, restrictive Permissions-Policy. Allow geolocation only for the intended first-party action; microphone/camera disabled until separately approved video feature.
- Escape all untrusted text; no raw review/message/bio HTML initially. Do not render unsanitized markdown or arbitrary inline SVG. Safely serialize JSON-LD against closing-script injection. Trusted external links use safe rel attributes and an allowlisted provider-origin policy.
- Provider URLs/redirects are constructed from allowlisted hosts and IDs. No arbitrary server-side fetch, private-network URL, unrestricted redirect, metadata endpoint or remote media import. Use egress restrictions and validate webhook/upload sizes before parsing.
- TLS at every nonlocal boundary, DB TLS verification and private networking where possible. Encrypt volumes/backups/object storage; separate migration/runtime roles. Use application-layer authenticated encryption for message bodies, questionnaires, sensitive narrative/evidence identifiers and MFA material, with per-domain/versioned keys from an approved secret/KMS system. Store authenticated context (record/domain ID), nonce and key version; test rotation/backfill. No homegrown crypto or end-to-end encryption claim.
- Pin trusted reverse-proxy hops, validate forwarded headers and request IDs; never blindly trust X-Forwarded-For. Use resource/time limits, connection pools, bounded queries, graceful shutdown and health probes that disclose no topology/secrets.

Proposed starting abuse budgets, tuned with pilot data: login 5 failed attempts per account/15 min plus 30/IP/15 min; recovery 3/account/hour plus 20/IP/hour; anonymous search 30/IP/min with provider spend caps; booking mutations 10/user/min; chat 30 messages/user/min with size/burst controls; upload intents 10/user/hour. Use progressive delays rather than permanent account lockout that enables denial of service. NAT/shared-network impact must be tested for India audiences. Counters use a distributed store before multiple API replicas; production startup checks reject a topology with ineffective per-process limits.

## Private messaging, uploads and staff access

Conversations exist for eligible booked pairs only. Participant status and grant are checked for join/history/send/read/reconnect even if a socket is already in a room. Admin roles have no automatic transcript access or background monitoring. Reporters choose the precise evidence shared, with purpose and consent recorded; the case reviewer sees only that evidence. Future legal-compulsion handling requires a separately documented narrow process, audited authority and minimized disclosure. Notifications display a generic new-message notice, not body text. Error tracking/session replay is disabled on confidential flows.

Only approved M4 evidence and owner marketing files are in initial upload scope; chat attachments need separate approval. Permit bounded JPEG/PNG/WebP and evidence PDFs after content sniffing and scanner policy review; reject executable/HTML/SVG/archive content initially. Quarantine originals, validate length/checksum/MIME, scan, sanitize images/strip location EXIF, and publish only approved derivatives. PDF evidence remains private/download-only, never embedded as trusted app content. Failed/unfinished uploads expire and cannot be finalized by another user.

Signed upload/download URLs are short-lived (download proposal 5 minutes), scoped to one object and action; URL possession is temporary capability, so never log URLs or place them in analytics. Authorize before issuance and finalization, bind the intent to uploader/parent resource, prohibit key traversal/overwrites and enforce bucket access policy. No public listing of private buckets. Scanner simulation/local storage are explicitly development-only; production upload enablement requires real scan/storage and expiry tests.

## Consent, nutrition safety and privacy controls

Provide clear purpose-specific notices and affirmative consent for sensitive questionnaire processing and sharing. Refusal does not block basic discovery/booking. Store notice version/hash, decision and timestamp; do not combine marketing with necessary terms. Every processing job rechecks consent; withdrawal invalidates future generation/sharing and purges eligible data under the documented schedule. Existing shared copies/financial legal exceptions need truthful explanations rather than a promise of instant universal erasure.

Use adult attestation and reject under-18 onboarding; do not retain a child's sensitive questionnaire while telling them they are ineligible. No exact date of birth/ID document is required just to browse. Professional credential/owner verification evidence is collected only for that purpose and minimized; do not mandate Aadhaar where alternative evidence suffices.

No target weight/calorie formulas are assumed safe for every user. Initial recommendations use balanced general templates and practical portions, not minimum-calorie or rapid-loss optimization. Allergens/preferences must remain exclusions across swaps; unknown cross-contamination is disclosed. Unsupported medical needs route to qualified care, without collecting extra diagnoses or storing unnecessary health narratives. Automated and professional advice are distinguished, reviews attach to exact versions, and a professional's status is rechecked before approval.

Maintain a dataset license/provenance register and source-backed tests. Recipe estimates state basis/quantity/yield and incomplete coverage. Mock providers cannot invent consumer nutrient numbers. An external AI/video/analytics processor requires a new privacy/data-flow review, approved credentials and minimum-data configuration before use.

User privacy controls include consent history/withdrawal, professional sharing revocation, optional marketing settings, account correction, asynchronous export/deletion/nomination/grievance status and a clear contact. Exports contain only the requester's data and authorized source references; avoid exporting another participant's private profile/evidence or licensed provider datasets. Require recent reauth, short artifact expiry and download auditing. Deletion confirmation must explain applicable retained financial/security records and shared-conversation treatment.

## India-first obligations and launch gates

The [government's DPDP Rules announcement](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014) describes phased commencement. The [MeitY framework](https://www.meity.gov.in/data-protection-framework) is the authoritative starting point for the Act, Rules and notifications. Do not equate publication with every provision being operative on 13 November 2026. Before live launch, maintain a legal-reviewed register of each applicable section/rule, Gazette commencement date, business duty, technical evidence and accountable owner; recheck dates at the actual launch time.

The register must cover lawful purpose/notice/consent and withdrawal, rights and grievance handling, children/guardian scope, processor contracts, security and breach notifications, retention/erasure, transfers/localization conditions, any Significant Data Fiduciary designation obligations and nomination handling. Do not claim blanket DPDP compliance or blanket India-only hosting based on assumptions. Data export is an offered product control, not an unsupported claim that every law mandates portability. M9 needs reviewed public notices/terms, grievance contact, operational rights SLA and processor/subprocessor inventory.

Separately assess the operative [CERT-In Directions](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf) and current official clarifications. Design for applicable cyber-incident reporting within six hours, required clock synchronization, designated contact and rolling 180-day ICT logs maintained in India, subject to confirmed applicability/current rules. Do not replace these with a generic 72-hour GDPR assumption. The incident matrix must distinguish CERT-In, DPDP, processor/contract and payment-provider triggers. Exact notification recipients/deadlines and retention exceptions require current review before release, without delaying incident response preparation.

Professional qualification/advertising rules, consumer disclosures, platform/intermediary obligations, India payments/settlement rules and applicable tax/invoicing retention are separate review items. Provider handles checkout; marketplace settlement/payouts need confirmed provider support and approved commercial structure. No launch with unreviewed claims of medical licensure or tax compliance.

## Proposed retention and deletion schedule

These are product defaults, not statutory retention assertions. Legal/security review in M9 resolves applicable minimums, maximums, holds and processor implementation before production. Retain less where feasible, while preserving required audit/financial evidence.

| Data | Proposed default | Deletion / exception behavior |
| --- | --- | --- |
| Exact user search coordinates | Request lifetime only | No logs/analytics/history; user separately opts into coarse saved area |
| External place content | Transient memory; no durable storage by default | Provider-specific allowed exceptions require recorded term + enforced expiry; IDs handled separately |
| Preauth sessions / auth tokens | Preauth ≤30 min; verify ≤24 h; reset ≤30 min | Expire/consume atomically; purge digests on short operational schedule |
| Revoked sessions / login abuse counters | Minimal security metadata, counters with short TTL | No bearer token/body; security logs subject to operative obligations |
| Account profile | While active; deletion job target ≤30 days after verified request | Immediate session/share revocation; retained records pseudonymized with reason |
| Nutrition answers/plans | User-controlled while active; purge eligible content ≤30 days after withdrawal/deletion | No continued generation/sharing; only minimal consent/audit proof retained when justified |
| Chat body/history | 12 months after last booking-linked activity, with earlier deletion controls | Purge/redact shared history consistently; disclose effects on both participants and narrow dispute holds |
| Claim/credential evidence files | 90 days after final decision unless active appeal requires documented extension | Retain minimal verified fact/date/method/expiry separately; do not retain full ID copies indefinitely |
| Quarantined/abandoned uploads | ≤24 h for incomplete; failed scan ≤7 days for review | No public access; deletion job and orphan reconciliation |
| Export artifacts | ≤24 h, shorter signed download TTL | Reauthentication and scoped signed URL; worker verifies deletion |
| Operational traces / optional analytics | Nonsecurity traces ≤14 days; raw opted-in analytics ≤30 days; aggregates ≤13 months | Minimal route codes/dimensions; no confidential bodies; security/ICT logs separate |
| ICT security logs | Plan for applicable rolling ≥180 days in India | Restricted access; validate mandated fields/duration; minimal payload, legal-reviewed policy |
| Admin audit / decision metadata | Proposed 2 years, adjusted to operative legal/security needs | Append-only while retained; minimize/pseudonymize subjects when lawful |
| Financial ledger/invoices/disputes | Finance/legal-reviewed schedule before M8 live use | No blanket user-delete cascade; restricted retained subject references |
| Encrypted backups | Proposed rolling ≤35 days; restore only into restricted environment | Tombstone ledger reapplies deletions before service resumes; required financial/security retention separately documented |

Legal holds must be narrow, reasoned, time-limited, access controlled and reviewed. They must not become a general exception to purging all health/chat content. Job evidence records IDs/status/timestamps without copying the deleted content. Deletion/export includes object storage, processors and retained export artifacts; a database soft-delete flag is insufficient.

## Logging, keys and operational response

Structured logs use timestamp, request ID, route template, actor pseudonymous reference where necessary, result code and latency. Never log Authorization/Cookie/Set-Cookie, reset tokens, passwords, full request URLs with coordinates, private attachments, evidence documents, raw chat/health bodies, payment secrets or signed URLs. Error/APM tools use field allowlists and sampling; scrub before export. Test redaction with representative sensitive payloads and confirm browser bundles contain no server secrets.

Secrets are injected per environment from an approved manager, never committed. [Backend environment example](../.env.example) has blank provider/auth secrets and explicitly local-only DB placeholders; [frontend environment example](../../frontend/.env.example) contains browser-safe configuration and public SSR settings. Production startup rejects placeholders/mock success for enabled features. Browser map keys are public credentials restricted by origin/API/quota; server Places/payment/encryption keys never use VITE_* names. Rotate compromised credentials, support webhook/key version overlap safely and record access. Do not download production data for tests.

Incident runbook: detect/triage and preserve minimal evidence → contain sessions/provider keys/affected feature flags → engage designated security/privacy owner → assess per-trigger reporting clocks → notify required authorities/affected people using reviewed process → recover from verified artifacts/backups → reconcile payments/deletions → document cause/fixes. Incident communication to others requires explicit authorization/workflow; P0 sends nothing. Run tabletop and restore drills before release.

Backups encrypt and restore under least privilege; validate RPO ≤24 h/RTO ≤4 h proposal with measured drills. Restore must apply deletion tombstones, avoid redelivering outbox payments/refunds, verify ledger/reconciliation and rotate exposed secrets. Release runbook identifies rollback artifact/feature flags; reverting code cannot undo a financial transaction or destructive migration.

## Security acceptance gates by milestone

- M1: validated config, sanitized errors/logs/health, separated test DB, stable pinned toolchain and initial CI checks.
- M2: complete session/CSRF/MFA/recovery controls, least-privilege roles, real privacy request lifecycle and authenticated cache clearing.
- M3: provider/storage/attribution review, explicit location permission, transient location handling and no private/restricted content in SSR/index/cache.
- M4/M5: claim/credential self-approval denial, private evidence controls, ownership isolation, capacity/exclusion races, expiry/suspension and dispute audit.
- M6: participant checks on every transport operation, session/grant revocation on live sockets, encrypted persist-before-ack, no confidential notifications/logs.
- M7: consent/allergen/source/missing-value/safety tests and qualified human review; revocation and version-specific advice validation.
- M8: sandbox signature/replay/order/refund/ledger/reconciliation evidence; separately approved commercial/settlement policy before live activation.
- M9: no unresolved critical/high security findings; manual privilege/access review, accessibility audit, legal/provider/retention register, incident/restore exercise, dependency scans and approved deployment artifact/target. Lower findings need explicit documented disposition.

Use meaningful adversarial tests rather than asserting middleware was called. Document actual evidence and unrun checks. A mocked scanner/payment/video provider, inaccessible database or untested socket deployment is a remaining issue, never proof of production readiness.
