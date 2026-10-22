$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskConfig = @{}
foreach ($taskLine in Get-Content -LiteralPath (Join-Path $taskRoot '.env')) {
  if ($taskLine -match '^([A-Z_]+)=(.*)$') { $taskConfig[$Matches[1]] = $Matches[2] }
}
$taskBase = 'http://localhost:8080'
if ($taskConfig['PUBLIC_URL'] -ne $taskBase -or $taskConfig['APP_ENV'] -eq 'production') { throw 'Smoke test is restricted to the documented localhost development installation.' }
if (-not $taskConfig['BOOTSTRAP_USERNAME'] -or -not $taskConfig['BOOTSTRAP_PASSWORD']) { throw 'Local bootstrap credentials are required for this smoke check.' }
$taskHeaders = @{ Origin = $taskBase }
$taskSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$taskHealth = Invoke-RestMethod -Uri ($taskBase + '/api/health')
if ($taskHealth.status -ne 'ok') { throw 'Health check failed.' }
$taskCredentials = @{ username = $taskConfig['BOOTSTRAP_USERNAME']; password = $taskConfig['BOOTSTRAP_PASSWORD'] } | ConvertTo-Json -Compress
$null = Invoke-RestMethod -Uri ($taskBase + '/api/login') -Method Post -ContentType 'application/json' -Body $taskCredentials -Headers $taskHeaders -WebSession $taskSession
$taskCookie = $taskSession.Cookies.GetCookies([Uri]$taskBase) | Where-Object { $_.Name -eq 'edupath_token' }
if (-not $taskCookie -or -not $taskCookie.HttpOnly) { throw 'JWT cookie must be HttpOnly.' }
try {
  $taskOverview = Invoke-RestMethod -Uri ($taskBase + '/api/overview') -WebSession $taskSession
  if (-not $taskOverview.user.assignments -or $null -eq $taskOverview.budget) { throw 'Admin overview failed.' }
  $taskSchool = Invoke-RestMethod -Uri ($taskBase + '/api/admin/school') -WebSession $taskSession
  if ($null -eq $taskSchool.classes -or $null -eq $taskSchool.subjects -or $null -eq $taskSchool.audit -or $null -eq $taskSchool.stats) { throw 'School administration data missing.' }
  if (-not $taskOverview.school.name -or $null -eq $taskOverview.management) { throw 'School overview context missing.' }
  $taskIntake = Invoke-RestMethod -Uri ($taskBase + '/api/admin/intake') -WebSession $taskSession
  if ($null -eq $taskIntake.cohorts -or $null -eq $taskIntake.students) { throw 'Intake catalog missing.' }
  $null = Invoke-RestMethod -Uri ($taskBase + '/api/budget/calls') -WebSession $taskSession
  foreach ($taskPayload in @('{"reference":"smoke-validation","confirmed":true}', '{"actualMicroUsd":0,"reference":"smoke-validation","confirmed":false}')) {
    $taskRejected = $false
    try { $null = Invoke-RestMethod -Uri ($taskBase + '/api/budget/calls/nonexistent/reconcile') -Method Post -ContentType 'application/json' -Body $taskPayload -Headers $taskHeaders -WebSession $taskSession }
    catch { if ([int]$_.Exception.Response.StatusCode -eq 400) { $taskRejected = $true } else { throw 'Unexpected status validating reconciliation.' } }
    if (-not $taskRejected) { throw 'Missing billing confirmation/amount was accepted.' }
  }
  $taskHTML = Invoke-WebRequest -UseBasicParsing -Uri ($taskBase + '/.env')
  if ($taskHTML.Content.Contains($taskConfig['JWT_SECRET']) -or $taskHTML.Content.Contains($taskConfig['BOOTSTRAP_PASSWORD'])) { throw 'Private configuration was exposed by the static server.' }
} finally {
  $null = Invoke-RestMethod -Uri ($taskBase + '/api/logout') -Method Post -ContentType 'application/json' -Body '{}' -Headers $taskHeaders -WebSession $taskSession
}
$taskLoggedOut = $false
try { $null = Invoke-RestMethod -Uri ($taskBase + '/api/me') -WebSession $taskSession }
catch { if ([int]$_.Exception.Response.StatusCode -eq 401) { $taskLoggedOut = $true } else { throw 'Unexpected status after logout.' } }
if (-not $taskLoggedOut) { throw 'Logged-out request was accepted.' }
Write-Output 'PASS: health, Admin login/overview, HttpOnly JWT, billing validation, private-file protection, and logout.'
