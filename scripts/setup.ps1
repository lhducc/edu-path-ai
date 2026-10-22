$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'private-files.ps1')
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskEnvPath = Join-Path $taskRoot '.env'
if (Test-Path -LiteralPath $taskEnvPath) { throw '.env already exists; preserve your existing configuration.' }
function New-Secret { $taskBytes = New-Object byte[] 32; $taskRng = [Security.Cryptography.RandomNumberGenerator]::Create(); try { $taskRng.GetBytes($taskBytes) } finally { $taskRng.Dispose() }; return [BitConverter]::ToString($taskBytes).Replace('-', '').ToLowerInvariant() }
$taskConfig = Get-Content -Raw -LiteralPath (Join-Path $taskRoot '.env.example')
$taskPassword = New-Secret
$taskConfig = $taskConfig.Replace('replace-with-a-long-random-password', $taskPassword).Replace('replace-with-at-least-32-random-characters', (New-Secret))
$taskConfig = $taskConfig.Replace('replace-with-a-runtime-random-password', (New-Secret))
$taskConfig = $taskConfig.Replace('BOOTSTRAP_USERNAME=', 'BOOTSTRAP_USERNAME=admin').Replace('BOOTSTRAP_PASSWORD=', 'BOOTSTRAP_PASSWORD=' + (New-Secret))
New-Item -ItemType File -Path $taskEnvPath -ErrorAction Stop | Out-Null
Protect-EduPathPrivatePath -Path $taskEnvPath
Set-Content -LiteralPath $taskEnvPath -Value $taskConfig -NoNewline
Protect-EduPathPrivatePath -Path $taskEnvPath
Write-Output 'Created private .env with random secrets. Review it locally; never share its contents in chat.'
