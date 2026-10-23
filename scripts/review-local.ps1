param([ValidateSet('start','stop','status')][string]$Command = 'start')
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'private-files.ps1')
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskFolder = Join-Path $taskRoot 'data/review'
$taskEnv = Join-Path $taskFolder 'review.env'
$taskCompose = Join-Path $taskRoot 'deploy/compose.review.yml'
function Invoke-ReviewCompose {
  & docker compose --project-name edupath-review --env-file $taskEnv -f $taskCompose @args
  if ($LASTEXITCODE -ne 0) { throw 'Local review operation failed; existing volumes were preserved.' }
}
if ($Command -ne 'start') {
  if (-not (Test-Path -LiteralPath $taskEnv)) { throw 'Review environment has not been initialized.' }
  if ($Command -eq 'stop') { Invoke-ReviewCompose stop } else { Invoke-ReviewCompose ps }
  exit 0
}
& docker info --format '{{.ServerVersion}}'
if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop and wait for its engine before retrying.' }
if (-not (Test-Path -LiteralPath $taskFolder)) { New-Item -ItemType Directory -Path $taskFolder | Out-Null }
Protect-EduPathPrivatePath -Path $taskFolder
if (-not (Test-Path -LiteralPath $taskEnv)) {
  New-Item -ItemType File -Path $taskEnv | Out-Null
  Protect-EduPathPrivatePath -Path $taskEnv
  $taskLines = foreach ($taskName in @('REVIEW_DB_PASSWORD','REVIEW_RUNTIME_PASSWORD','REVIEW_JWT_SECRET','REVIEW_ADMIN_PASSWORD','REVIEW_DEMO_PASSWORD')) {
    $taskBytes = [byte[]]::new(32)
    $taskRng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $taskRng.GetBytes($taskBytes) } finally { $taskRng.Dispose() }
    $taskName + '=' + [BitConverter]::ToString($taskBytes).Replace('-', '').ToLowerInvariant()
  }
  Set-Content -LiteralPath $taskEnv -Value $taskLines -Encoding ascii
}
Protect-EduPathPrivatePath -Path $taskEnv
Invoke-ReviewCompose --profile ops config --quiet
$taskRendered = & docker compose --project-name edupath-review --env-file $taskEnv -f $taskCompose --profile ops config --format json
if ($LASTEXITCODE -ne 0) { throw 'Cannot validate the review configuration.' }
$taskConfig = $taskRendered | ConvertFrom-Json
$taskApi = $taskConfig.services.api
if ($taskConfig.name -ne 'edupath-review' -or $taskApi.ports.Count -ne 1 -or
    $taskApi.ports[0].host_ip -ne '127.0.0.1' -or $taskApi.ports[0].published -ne '5177' -or
    $taskConfig.services.db.ports -or $taskApi.environment.DATABASE_URL -notmatch '^postgres://edupath_runtime:' -or
    $taskApi.environment.DEEPSEEK_API_KEY -or $taskApi.environment.GEMINI_API_KEY -or
    $taskApi.environment.AI_BUDGET_MICRO_USD -ne '0') {
  throw 'Review safety check failed: require isolated DB, loopback 5177, restricted runtime and disabled paid AI.'
}
foreach ($taskVolume in $taskConfig.volumes.PSObject.Properties) {
  if ($taskVolume.Value.external -or $taskVolume.Value.name -notlike 'edupath-review_*') { throw 'Review must not use shared or external volumes.' }
}
& docker build -t edupath-app:review -f (Join-Path $taskRoot 'deploy/Dockerfile') $taskRoot
if ($LASTEXITCODE -ne 0) { throw 'Review image build failed.' }
Invoke-ReviewCompose up -d --wait db
Invoke-ReviewCompose run --rm migrate
Get-Content -LiteralPath (Join-Path $taskRoot 'deploy/database-role.sql') | & docker compose --project-name edupath-review --env-file $taskEnv -f $taskCompose exec -T db psql -X -v ON_ERROR_STOP=1 -U edupath -d edupath
if ($LASTEXITCODE -ne 0) { throw 'Review runtime role provisioning failed.' }
$taskUserCount = & docker compose --project-name edupath-review --env-file $taskEnv -f $taskCompose exec -T db psql -X -U edupath -d edupath -Atc 'SELECT count(*) FROM users'
if ($LASTEXITCODE -ne 0) { throw 'Cannot inspect the isolated review database.' }
if ([int]$taskUserCount -eq 0) { Invoke-ReviewCompose run --rm bootstrap }
Invoke-ReviewCompose run --rm seed
Invoke-ReviewCompose up -d --wait api
Write-Output 'Review ready: http://127.0.0.1:5177/ (compiled frontend + real API; separate synthetic database).'
Write-Output 'Teacher: demo.gv; students: demo.hs01 through demo.hs10; admin: review.admin.'
Write-Output 'Private credentials: data/review/review.env. No paid AI; no public deployment; stop preserves data.'
