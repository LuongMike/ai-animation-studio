#Requires -Version 5.1
<#
.SYNOPSIS
Validates Dockerfiles and both Compose configurations (static), and reports
Docker daemon availability separately.
NOTE: Static validation does not require the Docker daemon to be running.
#>
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$root = Split-Path -Parent $PSScriptRoot
$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
if ($null -eq $dockerCmd) {
    throw 'Docker CLI is not installed.'
}

$composeCheck = (docker compose version 2>&1 | Out-String)
if ($composeCheck -notmatch 'Docker Compose version') {
    throw 'docker compose plugin is unavailable.'
}

$files = @(
    'backend\Dockerfile',
    'frontend\Dockerfile',
    'infrastructure\docker\compose.dev.yml',
    'infrastructure\docker\compose.prod.yml',
    'infrastructure\nginx\default.conf'
)
foreach ($f in $files) {
    if (-not (Test-Path (Join-Path $root $f))) {
        throw "Missing infrastructure file: $f"
    }
    Write-Output "OK   file: $f"
}

# Attach the repository root .env via --env-file so interpolation and env_file
# resolve against the same file. Fall back to .env.example when .env is absent
# (e.g. clean checkout / CI). Never write resolved config to disk.
$envFile = if (Test-Path (Join-Path $root '.env')) { '.env' } else { '.env.example' }
Write-Output "Using env file for Compose validation: $envFile"

$priorPostgresPassword = $env:POSTGRES_PASSWORD
$priorCors = $env:CORS_ALLOWED_ORIGINS
try {
    # Avoid stray shell values overriding the env file during validation.
    $env:POSTGRES_PASSWORD = ''
    $env:CORS_ALLOWED_ORIGINS = ''

    foreach ($compose in @('compose.dev.yml', 'compose.prod.yml')) {
        $path = Join-Path $root "infrastructure\docker\$compose"
        Write-Output "Validating: $compose"
        & docker compose --env-file (Join-Path $root $envFile) -f $path config --quiet
        if ($LASTEXITCODE -ne 0) {
            throw "docker compose config failed for $compose (exit $LASTEXITCODE)"
        }
    }
} finally {
    $env:POSTGRES_PASSWORD = $priorPostgresPassword
    $env:CORS_ALLOWED_ORIGINS = $priorCors
}

Write-Output 'PASS static configuration validation (Dockerfiles + dev/prod Compose)'

# Report daemon availability separately from static config validation.
$priorErrorAction = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
try {
    $daemonOutput = (docker info --format '{{.ServerVersion}}' 2>&1 | Out-String).Trim()
    $daemonExit = $LASTEXITCODE
} finally {
    $ErrorActionPreference = $priorErrorAction
}
if ($daemonExit -eq 0 -and -not [string]::IsNullOrWhiteSpace($daemonOutput) -and $daemonOutput -notmatch 'failed to connect|Cannot connect') {
    Write-Output "PASS Docker daemon available (server $daemonOutput)"
    Write-Output 'NOTE: Container runtime / image build / live health checks are not executed by this script.'
    Write-Output 'PASS validate-docker'
} else {
    Write-Output 'NOT VERIFIED Docker daemon unavailable - container runtime, image builds, and live health checks not verified.'
    Write-Output 'Manual verification required: start Docker daemon, then run `docker compose --env-file .env -f infrastructure/docker/compose.dev.yml up --build` and check /actuator/health.'
    Write-Output 'PARTIAL validate-docker (static config PASS; daemon NOT VERIFIED)'
}
