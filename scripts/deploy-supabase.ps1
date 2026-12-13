[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"

$ProjectRef = "sttwmfzyycwcjemxpihh"
$FunctionName = "make-server-6aa5e583"
$RepositoryRoot = Split-Path -Parent $PSScriptRoot

$OldToken = [Environment]::GetEnvironmentVariable(
    "SUPABASE_ACCESS_TOKEN", "Process"
)

function Get-ClipboardValue {
    param([string]$Message)

    Write-Host ""
    Write-Host $Message -ForegroundColor Cyan
    Read-Host "Copy it, then press ENTER here" | Out-Null

    $value = (Get-Clipboard -Raw).Trim()

    if ([string]::IsNullOrWhiteSpace($value)) {
        throw "Clipboard is empty."
    }

    return $value
}

try {
    Set-Location $RepositoryRoot

    if (-not (Get-Command npx -ErrorAction SilentlyContinue)) {
        throw "Node.js/npm was not found."
    }

    $requiredFiles = @(
        "supabase/config.toml",
        "supabase/functions/make-server-6aa5e583/index.ts",
        "supabase/functions/server/index.tsx",
        "supabase/functions/server/kv_store.tsx",
        "supabase/migrations/20261001000000_secure_make_kv_store.sql",
        "supabase/migrations/20261001000001_secure_gallery_storage.sql"
    )

    foreach ($file in $requiredFiles) {
        if (-not (Test-Path $file -PathType Leaf)) {
            throw "Missing file: $file"
        }
    }

    # Get Access Token from clipboard
    $env:SUPABASE_ACCESS_TOKEN = Get-ClipboardValue `
        "Copy your Supabase Access Token from the dashboard."

    # Get Session Pooler URI from clipboard
    $poolerUrl = Get-ClipboardValue `
        "Copy your FULL Session Pooler URI with the new database password."

    if (
        $poolerUrl -notmatch '^postgres(ql)?://' -or
        $poolerUrl -notmatch 'pooler\.supabase\.com' -or
        $poolerUrl -match '\[YOUR-PASSWORD\]'
    ) {
        throw "Invalid Session Pooler URI. Check the copied connection string."
    }

    Write-Host ""
    Write-Host "Starting database migration..." -ForegroundColor Cyan

    & npx --yes supabase@latest db push `
        "--db-url=$poolerUrl" `
        --yes

    if ($LASTEXITCODE -ne 0) {
        throw "Database migration failed."
    }

    Write-Host "Database migration successful." -ForegroundColor Green

    Write-Host "Deploying Edge Function..." -ForegroundColor Cyan

    & npx --yes supabase@latest functions deploy $FunctionName `
        "--project-ref=$ProjectRef" `
        --no-verify-jwt `
        --use-api `
        --yes

    if ($LASTEXITCODE -ne 0) {
        throw "Edge Function deployment failed."
    }

    Write-Host ""
    Write-Host "DEPLOYMENT COMPLETED!" -ForegroundColor Green

    $baseUrl = "https://$ProjectRef.supabase.co/functions/v1/$FunctionName"
    Write-Host "Health URL: $baseUrl/health"

}
catch {
    Write-Host ""
    Write-Host "DEPLOYMENT FAILED:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}
finally {
    if ($null -eq $OldToken) {
        Remove-Item Env:SUPABASE_ACCESS_TOKEN -ErrorAction SilentlyContinue
    }
    else {
        $env:SUPABASE_ACCESS_TOKEN = $OldToken
    }

    Set-Location $RepositoryRoot
}