<#
.SYNOPSIS
Run the backend locally with root .env loaded into the process environment.
.DESCRIPTION
Spring Boot does not read .env files by itself. This script loads .env (gitignored)
and starts Maven Wrapper in the backend directory.
#>
param(
    [string]$Goal = 'spring-boot:run'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root '.env'

if (Test-Path $envFile) {
    foreach ($line in Get-Content $envFile) {
        $trimmed = $line.Trim()
        if ($trimmed -eq '' -or $trimmed.StartsWith('#')) { continue }
        $eq = $trimmed.IndexOf('=')
        if ($eq -le 0) { continue }
        $name = $trimmed.Substring(0, $eq).Trim()
        $value = $trimmed.Substring($eq + 1).Trim().Trim('"', "'")
        if ($name -and -not [string]::IsNullOrEmpty($value) `
                -and [string]::IsNullOrEmpty([Environment]::GetEnvironmentVariable($name, 'Process'))) {
            [Environment]::SetEnvironmentVariable($name, $value, 'Process')
        }
    }
    Write-Output "Loaded environment from $envFile"
} else {
    Write-Warning "No .env found at $envFile; copy .env.example to .env and set JWT_SECRET."
}

Push-Location (Join-Path $root 'backend')
try {
    & .\mvnw.cmd -B $Goal
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
