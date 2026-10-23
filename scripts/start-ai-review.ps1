$ErrorActionPreference = 'Stop'
$trialRoot = Split-Path -Parent $PSScriptRoot
# Build/migrate/verify the ordinary isolated environment with paid AI disabled first.
& (Join-Path $PSScriptRoot 'review-local.ps1') start
if ($LASTEXITCODE -ne 0) { throw 'Local review setup failed.' }
$trialKeyFile = Join-Path $trialRoot 'data/local-ai/deepseek-test.env'
$trialKeyLine = Get-Content -LiteralPath $trialKeyFile | Where-Object { $_.StartsWith('DEEPSEEK_API_KEY=') } | Select-Object -First 1
if (-not $trialKeyLine) { throw 'Missing private local DeepSeek key.' }
$trialPreviousKey = $env:DEEPSEEK_API_KEY
try {
  $env:DEEPSEEK_API_KEY = $trialKeyLine.Substring(17).Trim().Trim('"').Trim("'")
  if (-not $env:DEEPSEEK_API_KEY) { throw 'Empty local DeepSeek key.' }
  $trialArgs = @('compose','--project-name','edupath-review','--env-file',(Join-Path $trialRoot 'data/review/review.env'),'-f',(Join-Path $trialRoot 'deploy/compose.review.yml'),'-f',(Join-Path $trialRoot 'deploy/compose.review-ai.yml'))
  & docker @trialArgs config --quiet
  if ($LASTEXITCODE -ne 0) { throw 'AI review configuration invalid.' }
  & docker @trialArgs up -d --wait api
  if ($LASTEXITCODE -ne 0) { throw 'AI review startup failed.' }
} finally { $env:DEEPSEEK_API_KEY = $trialPreviousKey }
Write-Output 'Local AI review ready: http://127.0.0.1:5177/ ; app budget cap $0.05, separate from playground spending.'
Write-Output 'No AI requests were sent by this script. Published knowledge is still required. No worker or public deployment started.'
