param(
  [string]$PostgresHome = '.tools/postgres',
  [int]$Port = 55432
)
$ErrorActionPreference = 'Stop'
if ($Port -lt 1024 -or $Port -gt 65535) { throw 'Invalid local database port' }
$workspace = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$pgHome = [System.IO.Path]::GetFullPath((Join-Path $workspace $PostgresHome))
$dataPath = [System.IO.Path]::GetFullPath((Join-Path $workspace '.local/pg17'))
if (-not $dataPath.StartsWith($workspace + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Unsafe cluster target' }
foreach ($required in @('bin/initdb.exe','bin/pg_ctl.exe','bin/psql.exe','share/extension/postgis.control')) {
  if (-not (Test-Path -LiteralPath (Join-Path $pgHome $required))) { throw "PostgreSQL 17 + PostGIS required in $PostgresHome ($required missing)" }
}
$ownerPath = Join-Path $workspace '.local/pg17-owner.txt'
New-Item -Path (Join-Path $workspace '.local') -ItemType Directory -Force | Out-Null
if (Test-Path -LiteralPath $dataPath) {
  if (-not (Test-Path -LiteralPath $ownerPath) -or (Get-Content -LiteralPath $ownerPath -Raw).Trim() -ne $workspace) { throw 'Refusing to use an unowned cluster' }
} else {
  Set-Content -LiteralPath $ownerPath -Value $workspace -Encoding UTF8
  & (Join-Path $pgHome 'bin/initdb.exe') -D $dataPath -U fitconnect_local -A trust --encoding=UTF8 --locale=C
  if ($LASTEXITCODE -ne 0) { throw 'Local cluster initialization failed; no reset attempted' }
}
$pgCtl = Join-Path $pgHome 'bin/pg_ctl.exe'
& $pgCtl -D $dataPath status | Out-Null
if ($LASTEXITCODE -ne 0) {
  & $pgCtl -D $dataPath -l (Join-Path $workspace '.local/postgres.log') -o "-p $Port -h 127.0.0.1" -w start
  if ($LASTEXITCODE -ne 0) { throw 'Local PostgreSQL start failed' }
}
$psql = Join-Path $pgHome 'bin/psql.exe'
$marker = Join-Path $workspace '.local/pg17-databases-ready.txt'
if (-not (Test-Path -LiteralPath $marker)) {
  & $psql -h 127.0.0.1 -p $Port -U fitconnect_local -d postgres -v ON_ERROR_STOP=1 -c 'CREATE DATABASE fitconnect_local;'
  if ($LASTEXITCODE -ne 0) { throw 'Fresh local database creation failed; no existing DB changed' }
  & $psql -h 127.0.0.1 -p $Port -U fitconnect_local -d fitconnect_local -v ON_ERROR_STOP=1 -f (Join-Path $workspace 'infra/postgres/init.sql')
  if ($LASTEXITCODE -ne 0) { throw 'Fresh local roles/test DB setup failed; inspect without resetting' }
  Set-Content -LiteralPath $marker -Value "Isolated workspace cluster on $Port" -Encoding UTF8
}
Write-Output "Isolated development PostgreSQL ready on 127.0.0.1:$Port. Trust authentication is loopback-only and DEVELOPMENT ONLY."
