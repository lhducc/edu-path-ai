$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskEnv = Join-Path $taskRoot 'data/pilot-setup-20261023/pilot.env'
$taskKeyFile = Join-Path $taskRoot 'data/local-ai/deepseek-test.env'
if (-not (Test-Path -LiteralPath $taskEnv)) { throw 'Initialize the pilot environment first.' }
$taskKeyLine = Get-Content -LiteralPath $taskKeyFile | Where-Object { $_.StartsWith('DEEPSEEK_API_KEY=') } | Select-Object -First 1
if (-not $taskKeyLine) { throw 'Missing private local DeepSeek key.' }
$taskCompose = @('compose', '--project-name', 'edupath-pilot-setup', '--env-file', $taskEnv, '-f', (Join-Path $taskRoot 'deploy/compose.pilot-setup.yml'))
# Initialize only the unused zero ceiling. Never reset spending or uncertain calls.
$taskSql = @'
BEGIN;
SELECT id FROM ai_budget WHERE id=1 FOR UPDATE;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM ai_budget WHERE id=1 AND (ceiling=50000 OR (ceiling=0 AND spent=0 AND reserved=0 AND NOT paused))) THEN
 RAISE EXCEPTION 'Existing budget requires explicit reconciliation'; END IF;
 IF NOT EXISTS(SELECT 1 FROM users u JOIN school_roles r ON r.user_id=u.id WHERE u.username='admin.thcscaidau' AND r.role='ADMIN' AND u.school_id='school-demo') THEN
 RAISE EXCEPTION 'Missing pilot admin'; END IF;
END $$;
INSERT INTO audit_logs(school_id,actor_id,action,entity_id,details,request_id)
 SELECT 'school-demo',u.id,'AI_DEMO_BUDGET_CONFIGURED','budget:1',jsonb_build_object('ceilingMicroUsd',50000,'model','deepseek-flash','inputPricePerMillionMicroUsd',300000,'outputPricePerMillionMicroUsd',1200000,'pricesVerifiedOn','2026-10-23','ownerAuthorized',true),'pilot-ai-opt-in'
 FROM users u WHERE u.username='admin.thcscaidau' AND u.school_id='school-demo' AND EXISTS(SELECT 1 FROM ai_budget WHERE id=1 AND ceiling=0);
UPDATE ai_budget SET ceiling=50000 WHERE id=1 AND ceiling=0 AND spent=0 AND reserved=0 AND NOT paused;
COMMIT;
'@
$taskSql | & docker @taskCompose exec -T db psql -X -v ON_ERROR_STOP=1 -U edupath -d edupath
if ($LASTEXITCODE -ne 0) { throw 'Budget initialization failed; AI not enabled.' }
$taskPreviousKey = $env:DEEPSEEK_API_KEY
try {
  $env:DEEPSEEK_API_KEY = $taskKeyLine.Substring(17).Trim().Trim('"').Trim("'")
  if (-not $env:DEEPSEEK_API_KEY) { throw 'Empty DeepSeek key.' }
  $taskAICompose = $taskCompose + @('-f', (Join-Path $taskRoot 'deploy/compose.pilot-setup-ai.yml'))
  & docker @taskAICompose config --quiet
  if ($LASTEXITCODE -ne 0) { throw 'Invalid AI override.' }
  & docker @taskAICompose up -d --no-deps --wait api
  if ($LASTEXITCODE -ne 0) { throw 'AI startup failed.' }
} finally { $env:DEEPSEEK_API_KEY = $taskPreviousKey }
Write-Output 'Local pilot AI configured at http://localhost:5180/ with $0.05 app cap. No AI requests sent.'
Write-Output 'Base pilot startup restores AI-off configuration. Reapply this explicit opt-in to enable it again.'
