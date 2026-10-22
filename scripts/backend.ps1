param([ValidateSet('serve','migrate','bootstrap','worker')][string]$Command='serve')
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
foreach ($taskLine in Get-Content -LiteralPath (Join-Path $taskRoot '.env')) {
  if ($taskLine -match '^([A-Z_]+)=(.*)$') { [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process') }
}
if ($Command -in @('migrate','bootstrap') -and $env:MIGRATION_DATABASE_URL) { $env:DATABASE_URL = $env:MIGRATION_DATABASE_URL }
Set-Location -LiteralPath (Join-Path $taskRoot 'src/be')
if ($Command -in @('serve','worker')) {
foreach ($taskSecretName in @('POSTGRES_PASSWORD','POSTGRES_RUNTIME_PASSWORD','MIGRATION_DATABASE_URL','BOOTSTRAP_PASSWORD')) { [Environment]::SetEnvironmentVariable($taskSecretName, $null, 'Process') }
}
& go run ./cmd/edupath $Command
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
if ($Command -eq 'migrate') {
  Get-Content -LiteralPath (Join-Path $taskRoot 'deploy/database-role.sql') | docker compose --project-directory $taskRoot exec -T db psql -X -v ON_ERROR_STOP=1 -U edupath -d edupath
}
exit $LASTEXITCODE
