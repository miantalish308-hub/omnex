# PostgreSQL Database Setup Script
$ErrorActionPreference = "Stop"

Write-Host "PostgreSQL Database Setup" -ForegroundColor Cyan
Write-Host ""

$pgPath = "C:\Program Files\PostgreSQL\17\bin"
$psqlPath = Join-Path $pgPath "psql.exe"

if (-not (Test-Path $psqlPath)) {
    Write-Host "ERROR: psql.exe not found at: $psqlPath" -ForegroundColor Red
    exit 1
}

Write-Host "Found PostgreSQL at: $pgPath" -ForegroundColor Green
Write-Host ""

# Try to connect and create database
Write-Host "Attempting to create database 'omnex_erp'..." -ForegroundColor Yellow
Write-Host ""

# Try common passwords
$passwords = @("postgres", "admin", "password", "root", "")

foreach ($pwd in $passwords) {
    $pwdDisplay = if ($pwd) { "*" * $pwd.Length } else { "(empty)" }
    Write-Host "Trying password: $pwdDisplay" -ForegroundColor Gray
    
    $env:PGPASSWORD = $pwd
    
    # Try to connect to postgres database first
    $testConn = & $psqlPath -U postgres -h localhost -d postgres -c "SELECT 1;" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "SUCCESS: Connection successful!" -ForegroundColor Green
        Write-Host ""
        
        # Check if database exists
        $dbCheck = & $psqlPath -U postgres -h localhost -d postgres -c "SELECT 1 FROM pg_database WHERE datname='omnex_erp';" -t 2>&1
        
        if ($dbCheck -match "1") {
            Write-Host "Database 'omnex_erp' already exists" -ForegroundColor Green
        } else {
            Write-Host "Creating database 'omnex_erp'..." -ForegroundColor Yellow
            $createResult = & $psqlPath -U postgres -h localhost -d postgres -c "CREATE DATABASE omnex_erp;" 2>&1
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host "Database created successfully!" -ForegroundColor Green
            } else {
                Write-Host "Failed to create database: $createResult" -ForegroundColor Red
                continue
            }
        }
        
        # Update .env file
        Write-Host ""
        Write-Host "Updating .env file..." -ForegroundColor Yellow
        
        $envFile = Join-Path $PSScriptRoot ".env"
        $envContent = Get-Content $envFile -Raw
        
        $newDbUrl = "postgresql://postgres:$pwd@localhost:5432/omnex_erp"
        
        if ($envContent -match "DATABASE_URL=") {
            $envContent = $envContent -replace "DATABASE_URL=.*", "DATABASE_URL=$newDbUrl"
        } else {
            $envContent += "`nDATABASE_URL=$newDbUrl`n"
        }
        
        Set-Content -Path $envFile -Value $envContent -NoNewline
        Write-Host ".env file updated" -ForegroundColor Green
        
        Write-Host ""
        Write-Host "Database setup complete!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Cyan
        Write-Host "1. Run: npm run db:migrate"
        Write-Host "2. Run: npm run db:seed (optional)"
        Write-Host "3. Start backend: npm run dev"
        
        exit 0
    }
}

Write-Host ""
Write-Host "ERROR: Could not connect with any common password" -ForegroundColor Red
Write-Host ""
Write-Host "Please do one of the following:" -ForegroundColor Yellow
Write-Host ""
Write-Host "Option 1: Reset PostgreSQL password" -ForegroundColor Cyan
Write-Host "  Run this command (replace 'newpassword' with your desired password):"
Write-Host "  '$psqlPath' -U postgres -h localhost -d postgres -c `"ALTER USER postgres PASSWORD 'newpassword';`""
Write-Host ""
Write-Host "Option 2: Update .env manually" -ForegroundColor Cyan
Write-Host "  Edit apps/backend/.env and update DATABASE_URL with your password:"
Write-Host "  DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/omnex_erp"
Write-Host ""

exit 1
