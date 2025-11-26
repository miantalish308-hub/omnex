# Quick PostgreSQL Password Reset Helper
Write-Host "PostgreSQL Password Reset Helper" -ForegroundColor Cyan
Write-Host ""

$pgPath = "C:\Program Files\PostgreSQL\17\bin"
$psqlPath = Join-Path $pgPath "psql.exe"

if (-not (Test-Path $psqlPath)) {
    Write-Host "ERROR: PostgreSQL not found at: $pgPath" -ForegroundColor Red
    exit 1
}

Write-Host "PostgreSQL found at: $pgPath" -ForegroundColor Green
Write-Host ""
Write-Host "This script will help you reset the PostgreSQL password." -ForegroundColor Yellow
Write-Host ""

$newPassword = Read-Host "Enter new password for 'postgres' user (or press Enter to use 'postgres123')"
if ([string]::IsNullOrWhiteSpace($newPassword)) {
    $newPassword = "postgres123"
}

Write-Host ""
Write-Host "Attempting to reset password..." -ForegroundColor Yellow
Write-Host "Note: You may need to enter the current password or Windows password" -ForegroundColor Gray
Write-Host ""

# Try to reset password
$resetCmd = "ALTER USER postgres PASSWORD '$newPassword';"
$result = & $psqlPath -U postgres -h localhost -d postgres -c $resetCmd 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "SUCCESS: Password reset!" -ForegroundColor Green
    Write-Host ""
    
    # Update .env file
    $envFile = Join-Path $PSScriptRoot ".env"
    if (Test-Path $envFile) {
        $envContent = Get-Content $envFile -Raw
        $newDbUrl = "postgresql://postgres:$newPassword@localhost:5432/omnex_erp"
        
        if ($envContent -match "DATABASE_URL=") {
            $envContent = $envContent -replace "DATABASE_URL=.*", "DATABASE_URL=$newDbUrl"
        } else {
            $envContent += "`nDATABASE_URL=$newDbUrl`n"
        }
        
        Set-Content -Path $envFile -Value $envContent -NoNewline
        Write-Host ".env file updated with new password" -ForegroundColor Green
    }
    
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "1. Create database: npm run db:migrate"
    Write-Host "2. Seed database (optional): npm run db:seed"
    Write-Host "3. Start backend: npm run dev"
} else {
    Write-Host "ERROR: Could not reset password" -ForegroundColor Red
    Write-Host "Error: $result" -ForegroundColor Red
    Write-Host ""
    Write-Host "Try using pgAdmin instead (see RESET_DB_PASSWORD.md)" -ForegroundColor Yellow
}

