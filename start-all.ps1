$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$JdkHome = Join-Path $Root ".tools\jdk17\jdk-17.0.21.1+2"
$MysqlBase = Join-Path $Root ".tools\mysql\mysql-8.4.3-winx64"
$MysqlData = Join-Path $Root ".tools\mysql-data"
$BackendDir = Join-Path $Root "backend"
$FrontendDir = Join-Path $Root "frontend"
$JarPath = Join-Path $BackendDir "target\hotel-reservation-backend-1.0.0.jar"

Write-Host "Starting MySQL 8.4.3 on port 3306..." -ForegroundColor Cyan
Start-Process -FilePath (Join-Path $MysqlBase "bin\mysqld.exe") `
  -ArgumentList "--basedir=`"$MysqlBase`"","--datadir=`"$MysqlData`"","--port=3306","--bind-address=127.0.0.1" `
  -WindowStyle Minimized

Start-Sleep -Seconds 4

Write-Host "Starting Spring Boot API on http://localhost:8080..." -ForegroundColor Cyan
$env:JAVA_HOME = $JdkHome
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = ""
Start-Process -FilePath (Join-Path $JdkHome "bin\java.exe") `
  -ArgumentList "-jar","`"$JarPath`"" `
  -WorkingDirectory $BackendDir `
  -WindowStyle Minimized

Start-Sleep -Seconds 8

Write-Host "Starting Angular frontend on http://localhost:4200..." -ForegroundColor Cyan
Start-Process -FilePath "npm.cmd" `
  -ArgumentList "start" `
  -WorkingDirectory $FrontendDir `
  -WindowStyle Minimized

Write-Host ""
Write-Host "All services started:" -ForegroundColor Green
Write-Host "  MySQL:      127.0.0.1:3306 (database: hotel_ops_db)"
Write-Host "  Spring API: http://localhost:8080/api/dashboard/summary"
Write-Host "  Angular UI: http://localhost:4200"
