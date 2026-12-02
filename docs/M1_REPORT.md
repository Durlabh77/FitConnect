# Milestone 1 — planning revision report

Status: **COMPLETE — documentation acceptance checks passed, 13 November 2026.** No application code is part of this milestone. Stopped before milestone 2.

## Changes

- Created the twelve canonical requested files: nine specifications in docs/, AGENTS.md, PLANS.md and root .env.example.
- Replaced the earlier broad roadmap with the approved MVP, new 1–9 numbering and apps/web + apps/api + packages/shared layout. No application directories/manifests are initialized yet.
- Added route navigation, five end-to-end journeys, five first wireframe groups, provider prerequisites, logical data/API contracts, security/retention requirements and traceable acceptance cases.
- Archived all nine previous planning/config files under docs/archive/prior-vision with original relative paths, a SHA-256 manifest and historical-only README. Preserved output/fitconnect-preview.html unchanged; it is not the canonical MVP or working frontend.
- Confirmed request-then-approve semantics: PENDING reserves zero; trial capacity and professional overlap protections apply transactionally on confirmation. Accounts are adult-only; discovery is India-wide and trials are individually verified-partner only.
- Deferred chat/video/payments/subscriptions/nutrition-generation/tracking/community/advanced analytics. Google live usage remains blocked, with no approved setup/account/keys/budget.

## Commands and evidence

Historical snapshot: the M1 replay below expects the 25 files and no-app state that existed at M1 completion. It is not a current-tree validator after M2. Use the current pnpm checks and [M2 report](M2_REPORT.md) for the application foundation. Archive/preview hashes remain independently verifiable.

Read-only inspection used `rg --files --hidden`, `Get-Content -LiteralPath AGENTS.md -Encoding UTF8`, `Get-Content -LiteralPath PLANS.md -Encoding UTF8` and the existing per-folder environment examples. Archive preparation used preflighted absolute-path containment/target-existence checks, `Get-FileHash -Algorithm SHA256`, per-file `Move-Item -LiteralPath` (not a recursive directory move), and JSON manifest creation; nine archive hashes passed immediately.

The read-only PowerShell validation passed with **12 required canonical files, 25 total preserved/current files, 93 local links, 621 consistent Markdown table rows, 63 unique environment keys, 46 unique acceptance IDs, FR-01–FR-12 and J-A–J-E traceability, all 13 specifically requested API contracts, nine unchanged archive files and an unchanged preview**. It also verified nonempty text, balanced fences, blank key/secret placeholders, no dangerous public key names, no active deferred API routes and no application initialization. `rg --files --hidden` confirms the file inventory. The final replay below records the same document/preservation gates after status updates; run from the FitConnect root in PowerShell. No dependencies are needed.

| Check | Result |
| --- | --- |
| Twelve requested files and canonical structure | PASS — all 12; 25 total files including archive, manifest, report and preview |
| Local links, fences, table column consistency | PASS — 93 local links, 621 table rows, balanced fences and nonempty files |
| Environment uniqueness, secret/public separation | PASS — 63 unique keys; blank provider/auth secrets and local-only database placeholders |
| Requirement/journey/acceptance traceability | PASS — 46 cases; all 12 functional IDs, five journeys and 13 requested API routes |
| Historical archive and preview preservation | PASS — nine byte-identical archived files plus unchanged preview SHA-256 |
| No application/Git/dependency initialization | PASS — no apps/packages/manifests/lockfile/node_modules/.git |
| Application lint/typecheck/unit/integration/E2E/build | N/A — no manifests/application code; not run or claimed passed |
| Google/live email/storage/scanner/staging checks | Not run — external setup/usage/deployment not approved |

```powershell
$ErrorActionPreference = 'Stop'
$required = @('docs/PRD.md','docs/USER_JOURNEYS.md','docs/ARCHITECTURE.md','docs/DATABASE.md','docs/API.md','docs/DESIGN_SYSTEM.md','docs/SECURITY.md','docs/INTEGRATIONS.md','docs/MVP_ACCEPTANCE.md','AGENTS.md','PLANS.md','.env.example')
foreach ($path in $required) { if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Missing: $path" } }
$files = @(Get-ChildItem -Recurse -Force -File)
if ($files.Count -ne 25) { throw 'Unexpected file inventory' }
foreach ($file in $files) {
  $content = Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8
  if ([string]::IsNullOrWhiteSpace($content)) { throw "Empty: $($file.Name)" }
  if ($file.Extension -ne '.md') { continue }
  if ([regex]::Matches($content, '(?m)^```').Count % 2 -ne 0) { throw "Fences: $($file.Name)" }
  foreach ($match in [regex]::Matches($content, '\[[^\]]*\]\(([^)]+)\)')) {
    $target = $match.Groups[1].Value
    if ($target -notmatch '^(https?://|#)') {
      if (-not (Test-Path -LiteralPath (Join-Path $file.DirectoryName ($target -split '#')[0]))) { throw "Link: $target" }
    }
  }
  $columns = $null
  foreach ($line in ($content -split '\r?\n')) {
    if ($line.StartsWith('|')) {
      $count = [regex]::Matches($line, '(?<!\\)\|').Count
      if ($null -eq $columns) { $columns = $count }
      if ($count -ne $columns) { throw "Table: $($file.Name)" }
    } else { $columns = $null }
  }
}
$envText = Get-Content .env.example -Raw -Encoding UTF8
$entries = @([regex]::Matches($envText, '(?m)^([A-Z][A-Z0-9_]*)=(.*)$'))
$keys = @($entries | ForEach-Object { $_.Groups[1].Value })
if ($keys.Count -ne 63 -or @($keys | Sort-Object -Unique).Count -ne 63) { throw 'Env keys' }
foreach ($entry in $entries) {
  $name = $entry.Groups[1].Value
  if ($name -match '(KEY|SECRET)$' -and $entry.Groups[2].Value.Trim() -ne '') { throw "Secret: $name" }
  if ($name -match '^VITE_.*(SECRET|PASSWORD|DATABASE|SESSION|TOKEN|PRIVATE)') { throw 'Public secret' }
}
$acceptance = Get-Content docs/MVP_ACCEPTANCE.md -Raw -Encoding UTF8
$cases = @([regex]::Matches($acceptance, '(?m)^\| (AC-[A-Z][0-9]{2}) \|') | ForEach-Object { $_.Groups[1].Value })
if ($cases.Count -ne 46 -or @($cases | Sort-Object -Unique).Count -ne 46) { throw 'Acceptance IDs' }
foreach ($n in 1..12) { if (-not $acceptance.Contains('FR-' + $n.ToString('00'))) { throw 'Missing functional trace' } }
$journeys = Get-Content docs/USER_JOURNEYS.md -Raw -Encoding UTF8
foreach ($letter in @('A','B','C','D','E')) { if (-not $journeys.Contains("## J-$letter") -or -not $acceptance.Contains("J-$letter")) { throw 'Journey trace' } }
$api = Get-Content docs/API.md -Raw -Encoding UTF8
$routes = @('GET /api/gyms/nearby','GET /api/gyms/search','GET /api/gyms/:id','GET /api/gyms/compare','POST /api/auth/register','POST /api/auth/login','POST /api/gyms/:id/claims','POST /api/gyms/:id/trials','GET /api/me/trials','GET /api/professionals','GET /api/professionals/:id','POST /api/consultations','GET /api/me/bookings')
foreach ($route in $routes) { if (-not $api.Contains($route)) { throw "API: $route" } }
if ($api -match '/api/(chat|messages|payments|subscriptions|nutrition|meal-plans|video)(/|\b)') { throw 'Deferred API' }
$manifest = Get-Content docs/archive/prior-vision/MANIFEST.json -Raw -Encoding UTF8 | ConvertFrom-Json
if (@($manifest.files).Count -ne 9) { throw 'Archive count' }
foreach ($record in $manifest.files) {
  if ((Get-FileHash -LiteralPath (Join-Path docs/archive/prior-vision $record.originalPath) -Algorithm SHA256).Hash -ne $record.sha256) { throw 'Archive changed' }
}
if ((Get-FileHash -LiteralPath $manifest.preservedPreview.path -Algorithm SHA256).Hash -ne $manifest.preservedPreview.sha256) { throw 'Preview changed' }
foreach ($path in @('.git','package.json','pnpm-lock.yaml','apps','packages','node_modules')) { if (Test-Path -LiteralPath $path) { throw "App initialization: $path" } }
Write-Output 'PASS: milestone 1 document, configuration, traceability and preservation gates.'
```

## Manual review and remaining issues

1. Review PRD scope and PLANS milestone numbering; confirm deferred features are absent from the active MVP.
2. Follow navigation and wireframes in DESIGN_SYSTEM and J-A–J-E in USER_JOURNEYS, checking pending vs confirmed labels and unknown/provider facts.
3. Review DATABASE transaction protocols and API permission tables, especially approval races, cross-branch access and private evidence.
4. Review INTEGRATIONS G1–G6; actual Google setup, masks/pricing review, keys, quotas and paid live tests remain blocked.
5. Review SECURITY and MVP_ACCEPTANCE for operational/legal/provider/QA gates. No application test or production-readiness claim is implied by passing document checks.

Remaining dependencies: M2 needs explicit approval, stable-version compatibility resolution and actual local database/tooling verification. M4 requires approved Google prerequisites/live evidence. M7/M8 need independent ownership/qualification reviewers and production private storage/scanning; M9 needs actual hosting/processors/mail/legal/support and authorized staging verification. No paid API calls, external account changes, migrations, deployment or third-party messages occurred.

Stop after milestone 1. Milestone 2 is the next proposed application foundation iteration and is not started.
