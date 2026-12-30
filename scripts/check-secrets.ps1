#Requires -Version 5.1
<#
.SYNOPSIS
Checks for committed real environment files and obvious secret patterns.
Never prints matched values.
#>
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$root = Split-Path -Parent $PSScriptRoot

# 1. Real env files must not be present (example files are allowed).
$tracked = & git -C $root ls-files
if ($LASTEXITCODE -eq 0) {
    foreach ($file in $tracked) {
        if ($file -match '(^|/)\.env(\.(dev|prod|local|test))?$' -and $file -ne '.env.example' -and $file -notmatch '\.env\.example$') {
            throw "Real environment file is tracked by git: $file"
        }
    }
    Write-Output 'OK   no real env files tracked by git'
}

foreach ($envFile in @('.env', '.env.dev', '.env.prod', '.env.local')) {
    if (Test-Path (Join-Path $root $envFile)) {
        Write-Output "WARN untracked local env file exists (ignored by git): $envFile"
    }
}

# 2. Scan repository root files (including .env.example) and source directories
# for suspicious secret assignments. Known non-secret placeholders are excluded.
$scanDirs = @('backend\src', 'frontend\src', 'infrastructure', 'scripts', 'docs', '.github', '.cursor', 'skills', '.')
$patterns = @(
    '(GOOGLE_AI_API_KEY|R2_SECRET_ACCESS_KEY|DB_PASSWORD|POSTGRES_PASSWORD)\s*[:=]\s*["'']?[A-Za-z0-9_\-/+=]{16,}',
    'AKIA[0-9A-Z]{16}',
    'AIza[0-9A-Za-z_\-]{35}'
)
# Non-secret local/CI placeholders and secret-context references (not literal values).
$allowList = @(
    'ci-ephemeral-test-password',
    'change-me-locally'
)
$hits = 0
$scannedFiles = 0
foreach ($dir in $scanDirs) {
    $full = Join-Path $root $dir
    if (-not (Test-Path $full)) { continue }
    $files = if ($dir -eq '.') {
        Get-ChildItem -Path $full -File
    } else {
        Get-ChildItem -Path $full -Recurse -File
    }
    $files |
        Where-Object {
            $_.Extension -in @('.java', '.ts', '.tsx', '.yml', '.yaml', '.ps1', '.md', '.conf', '.xml', '.mjs', '.example', '.mdc') -or
            $_.Name -eq '.env.example'
        } |
        ForEach-Object {
            $scannedFiles++
            $lines = Get-Content -LiteralPath $_.FullName
            foreach ($line in $lines) {
                if ($line -match '\$\{\{\s*secrets\.') { continue }
                $allowed = $false
                foreach ($allowedValue in $allowList) {
                    if ($line -match [regex]::Escape($allowedValue)) { $allowed = $true; break }
                }
                if ($allowed) { continue }
                foreach ($pattern in $patterns) {
                    if ($line -match $pattern) {
                        $hits++
                        Write-Output "FAIL potential secret pattern in: $($_.FullName.Substring($root.Length + 1))"
                    }
                }
            }
        }
}
Write-Output "INFO pattern scan covered $scannedFiles files (root files and .env.example included)"
if ($hits -gt 0) {
    throw "$hits potential secret pattern(s) detected. Values are not printed."
}
Write-Output 'OK   no suspicious secret patterns in scanned sources'

# 3. Security scanner status is reported honestly.
$gitleaks = Get-Command gitleaks -ErrorAction SilentlyContinue
if ($null -eq $gitleaks) {
    Write-Output 'NOT VERIFIED gitleaks is unavailable (NOT INSTALLED); pattern scan only - manual secret audit recommended.'
} else {
    Write-Output 'Running: gitleaks detect --no-git --source <root>'
    & gitleaks detect --no-git --source $root --exit-code 1
    if ($LASTEXITCODE -ne 0) {
        throw "gitleaks reported findings (exit $LASTEXITCODE)"
    }
    Write-Output 'PASS gitleaks: no findings'
}

Write-Output 'PASS check-secrets (pattern scan)'
