param([string]$PostgresHome = '.tools/postgres')
$ErrorActionPreference = 'Stop'
$workspace = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$dataPath = [System.IO.Path]::GetFullPath((Join-Path $workspace '.local/pg17'))
$ownerPath = Join-Path $workspace '.local/pg17-owner.txt'
if (-not $dataPath.StartsWith($workspace + '\', [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $ownerPath) -or (Get-Content -LiteralPath $ownerPath -Raw).Trim() -ne $workspace) { throw 'Refusing to stop an unowned cluster' }
& (Join-Path (Join-Path $workspace $PostgresHome) 'bin/pg_ctl.exe') -D $dataPath -m fast -w stop
if ($LASTEXITCODE -ne 0) { throw 'Local PostgreSQL stop failed' }
