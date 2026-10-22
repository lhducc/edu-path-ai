param([ValidateSet('seed','serve')][string]$Command='seed')
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'private-files.ps1')
$taskRoot = Split-Path -Parent $PSScriptRoot
foreach ($taskLine in Get-Content -LiteralPath (Join-Path $taskRoot '.env')) {
  if ($taskLine -match '^([A-Z_]+)=(.*)$') { [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process') }
}
if ($env:APP_ENV -eq 'production' -or $env:DATABASE_URL -notmatch '@(localhost|127\.0\.0\.1):5432/edupath\?') {
  throw 'This helper is restricted to the existing localhost development database.'
}
Set-Location -LiteralPath (Join-Path $taskRoot 'src/be')
if ($Command -eq 'serve') {
  # The existing frontend dev server proxies /api to 8080. Origin validation stays enabled.
  $env:PUBLIC_URL = 'http://127.0.0.1:5177'
  $env:HTTP_ADDR = '127.0.0.1:8080'
foreach ($taskSecretName in @('POSTGRES_PASSWORD','POSTGRES_RUNTIME_PASSWORD','MIGRATION_DATABASE_URL','BOOTSTRAP_PASSWORD')) { [Environment]::SetEnvironmentVariable($taskSecretName, $null, 'Process') }
  & go run ./cmd/edupath serve
  exit $LASTEXITCODE
}
$taskCredentialPath = Join-Path $taskRoot '.env.classroom-demo'
if (Test-Path -LiteralPath $taskCredentialPath) {
  $taskCredentialLine = Get-Content -LiteralPath $taskCredentialPath | Where-Object { $_.StartsWith('DEMO_PASSWORD=') }
  if (-not $taskCredentialLine) { throw 'The classroom credential file is incomplete; do not reseed or reset existing accounts.' }
  $env:DEMO_PASSWORD = $taskCredentialLine.Substring(14)
} else {
  $taskBytes = [byte[]]::new(24)
  $taskRng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try { $taskRng.GetBytes($taskBytes) } finally { $taskRng.Dispose() }
  $env:DEMO_PASSWORD = [BitConverter]::ToString($taskBytes).Replace('-', '').ToLowerInvariant()
}
if (-not (Test-Path -LiteralPath $taskCredentialPath)) {
  New-Item -ItemType File -Path $taskCredentialPath -ErrorAction Stop | Out-Null
  Protect-EduPathPrivatePath -Path $taskCredentialPath
  Set-Content -LiteralPath $taskCredentialPath -Value ('DEMO_PASSWORD=' + $env:DEMO_PASSWORD) -Encoding utf8
}
Protect-EduPathPrivatePath -Path $taskCredentialPath
try {
  if ($env:MIGRATION_DATABASE_URL) { $env:DATABASE_URL = $env:MIGRATION_DATABASE_URL }
  & go run ./cmd/edupath migrate
  if ($LASTEXITCODE -ne 0) { throw 'Migration failed.' }
  Get-Content -LiteralPath (Join-Path $taskRoot 'deploy/database-role.sql') | docker compose --project-directory $taskRoot exec -T db psql -X -v ON_ERROR_STOP=1 -U edupath -d edupath
  if ($LASTEXITCODE -ne 0) { throw 'Runtime role provisioning failed.' }
  & go run ./cmd/edupath seed-classroom
  if ($LASTEXITCODE -ne 0) { throw 'Classroom seed failed; existing data and passwords were preserved.' }
  Write-Output 'Ready: class 6A1, demo.gv, demo.hs01 through demo.hs10, and two 15-question decks. No attempts/results were generated.'
  Write-Output ('Local-only credentials are in ' + $taskCredentialPath + '. Do not commit or use these accounts in production.')
} finally {
  Remove-Item Env:DEMO_PASSWORD -ErrorAction SilentlyContinue
}
