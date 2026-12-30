#Requires -Version 5.1
<#
.SYNOPSIS
Builds and tests the Spring Boot backend using Maven Wrapper.
#>
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$backendDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'backend'
$wrapper = Join-Path $backendDir 'mvnw.cmd'

if (-not (Test-Path $wrapper)) {
    throw "Maven Wrapper not found at $wrapper"
}

Push-Location $backendDir
try {
    Write-Output 'Running: mvnw.cmd clean verify'
    & $wrapper -B clean verify
    if ($LASTEXITCODE -ne 0) {
        throw "Backend verification failed with exit code $LASTEXITCODE"
    }
} finally {
    Pop-Location
}

Write-Output 'PASS validate-backend'
