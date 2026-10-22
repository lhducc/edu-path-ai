$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskDatabaseLine = Get-Content -LiteralPath (Join-Path $taskRoot '.env') | Where-Object { $_.StartsWith('MIGRATION_DATABASE_URL=') }
if (-not $taskDatabaseLine) { throw 'Missing local .env MIGRATION_DATABASE_URL.' }
$taskDatabase = $taskDatabaseLine.Substring(23)
if ($taskDatabase -notmatch '@(localhost|127\.0\.0\.1):5432/edupath\?') { throw 'This test helper only permits the documented local database.' }
$taskRuntimeLine = Get-Content -LiteralPath (Join-Path $taskRoot '.env') | Where-Object { $_.StartsWith('DATABASE_URL=') }
$env:TEST_RUNTIME_DATABASE_URL = $taskRuntimeLine.Substring(13)
$env:TEST_DATABASE_URL = $taskDatabase.Replace('/edupath?', '/edupath_test?')
& docker compose --project-directory $taskRoot exec -T db psql -U edupath -d edupath_test -c 'CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public'
if ($LASTEXITCODE -ne 0) { throw 'Cannot prepare pgvector in the local test database.' }
Set-Location -LiteralPath (Join-Path $taskRoot 'src/be')
& go test ./... -count=1 -v
exit $LASTEXITCODE
