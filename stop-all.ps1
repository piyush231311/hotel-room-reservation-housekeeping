Write-Host "Stopping Hotel Room Reservation and Housekeeping services..." -ForegroundColor Yellow

$ports = @(4200, 8080, 3306)
foreach ($port in $ports) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  foreach ($c in $conns) {
    try {
      Stop-Process -Id $c.OwningProcess -Force -ErrorAction Stop
      Write-Host "Stopped PID $($c.OwningProcess) on port $port" -ForegroundColor Green
    } catch {
      Write-Host "Could not stop PID $($c.OwningProcess) on port $port" -ForegroundColor Red
    }
  }
}

Write-Host "Done." -ForegroundColor Green
