#Requires -Version 5.1
<#
.SYNOPSIS
Validates required development tools and Java/Node versions.
#>
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$root = Split-Path -Parent $PSScriptRoot
$required = @('java', 'node', 'npm', 'git', 'docker')

function Assert-Tool {
    param([string]$Name)
    $cmd = Get-Command $Name -ErrorAction SilentlyContinue
    if ($null -eq $cmd) {
        throw "MISSING TOOL: $Name is not on PATH."
    }
    Write-Output "OK   tool: $Name ($($cmd.Source))"
}

foreach ($tool in $required) {
    Assert-Tool -Name $tool
}

$ErrorActionPreference = 'Continue'
$javaVersionOutput = (java -version 2>&1 | Out-String)
$ErrorActionPreference = 'Stop'
$javaVersion = ($javaVersionOutput -split "`n")[0]
if ($javaVersion -notmatch 'version "21\.') {
    throw "Java 21 is required; detected: $javaVersion"
}
Write-Output "OK   Java 21 detected"

$nodeMajor = [int]((& node -v).Trim().TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 20) {
    throw "Node.js >= 20 is required; detected: $nodeMajor"
}
Write-Output "OK   Node.js >= 20 detected"

if (-not (Test-Path (Join-Path $root 'backend\mvnw.cmd'))) {
    throw 'Maven Wrapper (backend/mvnw.cmd) is missing.'
}
Write-Output "OK   Maven Wrapper present"

if (-not (Test-Path (Join-Path $root '.env.example'))) {
    throw '.env.example is missing.'
}
Write-Output "OK   .env.example present"

$composeVersion = (docker compose version 2>&1 | Out-String)
if ($composeVersion -notmatch 'Docker Compose version') {
    throw 'docker compose plugin is not available.'
}
Write-Output "OK   docker compose plugin available"

Write-Output 'PASS validate-environment'
