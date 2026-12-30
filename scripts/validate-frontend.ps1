#Requires -Version 5.1
<#
.SYNOPSIS
Runs frontend lint, TypeScript checks, and production build.
#>
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$frontendDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'frontend'
if (-not (Test-Path (Join-Path $frontendDir 'node_modules'))) {
    throw 'frontend/node_modules missing. Run: npm install (in frontend/)'
}

Push-Location $frontendDir
try {
    foreach ($script in @('lint', 'typecheck', 'build')) {
        Write-Output "Running: npm run $script"
        & npm run $script
        if ($LASTEXITCODE -ne 0) {
            throw "Frontend '$script' failed with exit code $LASTEXITCODE"
        }
    }
} finally {
    Pop-Location
}

Write-Output 'PASS validate-frontend'
