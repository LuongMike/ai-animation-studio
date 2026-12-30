#Requires -Version 5.1
<#
.SYNOPSIS
Runs all Phase 0 validation scripts in order and stops on first failure.
#>
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$scripts = @(
    'validate-environment.ps1',
    'check-secrets.ps1',
    'validate-backend.ps1',
    'validate-frontend.ps1',
    'validate-docker.ps1'
)

foreach ($name in $scripts) {
    $path = Join-Path $PSScriptRoot $name
    Write-Output "=== $name ==="
    & powershell -NoProfile -ExecutionPolicy Bypass -File $path
    if ($LASTEXITCODE -ne 0) {
        throw "$name failed with exit code $LASTEXITCODE"
    }
}

Write-Output 'PASS validate-project'
