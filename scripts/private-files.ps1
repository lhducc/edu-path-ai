param([switch]$Apply)
$ErrorActionPreference = 'Stop'
function Protect-EduPathPrivatePath {
  param([Parameter(Mandatory)][string]$Path)
  $taskItem = Get-Item -LiteralPath $Path -Force
  if ($taskItem.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Refusing to change permissions through a link.' }
  $taskOwner = [Security.Principal.WindowsIdentity]::GetCurrent().User
  $taskAllowed = @($taskOwner.Value, 'S-1-5-18', 'S-1-5-32-544')
  $taskAcl = Get-Acl -LiteralPath $taskItem.FullName
  if ($taskAcl.GetOwner([Security.Principal.SecurityIdentifier]).Value -notin $taskAllowed) { throw 'Private path has an unexpected owner; review ownership before changing its permissions.' }
  if ($taskItem.PSIsContainer) {
    $taskInheritance = [Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit'
  } else {
    $taskInheritance = [Security.AccessControl.InheritanceFlags]::None
  }
  # Modify only the DACL, preserving trusted ownership and audit rules.
  $taskAcl.SetAccessRuleProtection($true, $false)
  foreach ($taskRule in @($taskAcl.GetAccessRules($true, $false, [Security.Principal.SecurityIdentifier]))) { $taskAcl.RemoveAccessRuleSpecific($taskRule) }
  foreach ($taskSid in $taskAllowed | Select-Object -Unique) {
    $taskIdentity = New-Object Security.Principal.SecurityIdentifier($taskSid)
    $taskRule = New-Object Security.AccessControl.FileSystemAccessRule($taskIdentity, 'FullControl', $taskInheritance, 'None', 'Allow')
    $taskAcl.AddAccessRule($taskRule)
  }
  # Persist only the modified access rules; Set-Acl also requests audit privileges
  # on some Windows hosts even when no audit rules have changed.
  if ($taskItem.PSIsContainer) {
    [IO.Directory]::SetAccessControl($taskItem.FullName, $taskAcl)
  } else {
    [IO.File]::SetAccessControl($taskItem.FullName, $taskAcl)
  }
  foreach ($taskRule in (Get-Acl -LiteralPath $taskItem.FullName).Access) {
    if ($taskRule.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -notin $taskAllowed) { throw 'Unexpected private-file permission after applying ACL.' }
  }
}
if ($Apply) {
  $taskRoot = [IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
  foreach ($taskFile in Get-ChildItem -LiteralPath $taskRoot -File -Force -Filter '.env*' | Where-Object { $_.Name -ne '.env.example' }) {
    Protect-EduPathPrivatePath -Path $taskFile.FullName
  }
  $taskData = Join-Path $taskRoot 'data'
  if (Test-Path -LiteralPath $taskData) {
    Protect-EduPathPrivatePath -Path $taskData
    foreach ($taskItem in Get-ChildItem -LiteralPath $taskData -Recurse -Force) { Protect-EduPathPrivatePath -Path $taskItem.FullName }
  }
  Write-Output 'Private env files and local data permissions verified. Secret values were not printed or changed.'
}
