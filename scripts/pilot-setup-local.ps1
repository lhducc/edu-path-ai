param([ValidateSet('start','stop','status')][string]$Command = 'start')
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'private-files.ps1')
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskFolder = Join-Path $taskRoot 'data/pilot-setup-20261023'
$taskEnv = Join-Path $taskFolder 'pilot.env'
$taskCompose = Join-Path $taskRoot 'deploy/compose.pilot-setup.yml'
function Invoke-PilotCompose {
  & docker compose --project-name edupath-pilot-setup --env-file $taskEnv -f $taskCompose @args
  if ($LASTEXITCODE -ne 0) { throw 'Pilot operation failed; existing data was preserved.' }
}
if ($Command -ne 'start') {
  if (-not (Test-Path -LiteralPath $taskEnv)) { throw 'Pilot environment is not initialized.' }
  if ($Command -eq 'stop') { Invoke-PilotCompose stop } else { Invoke-PilotCompose ps }
  exit 0
}
if (-not (Test-Path -LiteralPath $taskFolder)) { New-Item -ItemType Directory -Path $taskFolder | Out-Null }
Protect-EduPathPrivatePath -Path $taskFolder
if (-not (Test-Path -LiteralPath $taskEnv)) {
  $taskLines = foreach ($taskName in @('PILOT_DB_PASSWORD','PILOT_RUNTIME_PASSWORD','PILOT_JWT_SECRET','PILOT_ADMIN_PASSWORD')) {
    $taskBytes = [byte[]]::new(32)
    $taskRng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $taskRng.GetBytes($taskBytes) } finally { $taskRng.Dispose() }
    $taskName + '=' + [BitConverter]::ToString($taskBytes).Replace('-', '').ToLowerInvariant()
  }
  Set-Content -LiteralPath $taskEnv -Value $taskLines -Encoding ascii
}
Protect-EduPathPrivatePath -Path $taskEnv
$taskSecrets = @{}
Get-Content -LiteralPath $taskEnv | ForEach-Object {
  if ($_ -match '^([^#=]+)=(.*)$') { $taskSecrets[$matches[1]] = $matches[2] }
}
$taskConfigText = & docker compose --project-name edupath-pilot-setup --env-file $taskEnv -f $taskCompose --profile ops config --format json
if ($LASTEXITCODE -ne 0) { throw 'Cannot validate pilot configuration.' }
$taskConfig = $taskConfigText | ConvertFrom-Json
$taskApi = $taskConfig.services.api
if ($taskConfig.name -ne 'edupath-pilot-setup' -or
    $taskApi.ports.Count -ne 1 -or $taskApi.ports[0].host_ip -ne '127.0.0.1' -or $taskApi.ports[0].published -ne '5180' -or
    $taskApi.environment.PUBLIC_URL -ne 'http://localhost:5180' -or
    $taskConfig.services.db.ports -or $taskConfig.services.worker -or $taskConfig.services.seed -or
    $taskConfig.services.bootstrap.command[0] -ne 'bootstrap-empty' -or
    $taskApi.environment.DATABASE_URL -notmatch '^postgres://edupath_runtime:') {
  throw 'Pilot isolation check failed.'
}
foreach ($taskService in $taskConfig.services.PSObject.Properties) {
  $taskSettings = $taskService.Value.environment
  if ($taskSettings.DEEPSEEK_API_KEY -or $taskSettings.GEMINI_API_KEY -or
      ($taskService.Name -ne 'db' -and $taskSettings.AI_BUDGET_MICRO_USD -ne '0')) {
    throw 'Pilot must not enable paid AI.'
  }
}
foreach ($taskVolume in $taskConfig.volumes.PSObject.Properties) {
  if ($taskVolume.Value.external -or $taskVolume.Value.name -notlike 'edupath-pilot-setup_*') { throw 'Pilot must have separate volumes.' }
}
& docker build -t edupath-app:pilot-setup -f (Join-Path $taskRoot 'deploy/Dockerfile') $taskRoot
if ($LASTEXITCODE -ne 0) { throw 'Pilot build failed.' }
Invoke-PilotCompose up -d --wait db
Invoke-PilotCompose run --rm migrate
Get-Content -LiteralPath (Join-Path $taskRoot 'deploy/database-role.sql') | & docker compose --project-name edupath-pilot-setup --env-file $taskEnv -f $taskCompose exec -T db psql -X -v ON_ERROR_STOP=1 -U edupath -d edupath
if ($LASTEXITCODE -ne 0) { throw 'Runtime role provisioning failed.' }
$taskUserCount = & docker compose --project-name edupath-pilot-setup --env-file $taskEnv -f $taskCompose exec -T db psql -X -v ON_ERROR_STOP=1 -U edupath -d edupath -Atc 'SELECT count(*) FROM users'
if ($LASTEXITCODE -ne 0) { throw 'Cannot inspect pilot database.' }
if ([int]$taskUserCount -eq 0) { Invoke-PilotCompose run --rm bootstrap }
Invoke-PilotCompose up -d --wait api
$taskGuide = @(
  '# Tai khoan quan tri - moi truong setup moi',
  '',
  'URL: http://localhost:5180/',
  'Username: admin.thcscaidau',
  ('Password: ' + $taskSecrets.PILOT_ADMIN_PASSWORD),
  '',
  'Moi truong rieng, khong dung mat khau/du lieu cua ban cu cong 5177.',
  'Chi co admin va nha truong tam; chu san pham se huong dan setup.',
  'Khong seed lai. Khong goi AI tra phi. Khong dua file nay len Git.'
)
Set-Content -LiteralPath (Join-Path $taskFolder 'TAI_KHOAN_ADMIN.md') -Value $taskGuide -Encoding utf8
Protect-EduPathPrivatePath -Path (Join-Path $taskFolder 'TAI_KHOAN_ADMIN.md')
Write-Output 'New setup environment ready: http://localhost:5180/ . Existing 5177 data preserved.'
Write-Output 'Admin: admin.thcscaidau. Password stored privately in data/pilot-setup-20261023/TAI_KHOAN_ADMIN.md .'
Write-Output 'No seed, worker or paid AI. Re-running start preserves setup data.'
