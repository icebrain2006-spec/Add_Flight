# 같은 Wi-Fi에서 폰으로 즉시 테스트하는 로컬 웹 서버 스크립트
# 사용: powershell -ExecutionPolicy Bypass -File serve-local.ps1
$port = 8080
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet' -and $_.IPAddress -notlike '169.*' } | Select-Object -First 1 -ExpandProperty IPAddress)
if (-not $ip) { $ip = 'localhost' }

Write-Host "=== 하츄핑 공부 대모험 로컬 테스트 서버 ===" -ForegroundColor Magenta
Write-Host "PC 주소: http://localhost:$port" -ForegroundColor Cyan
Write-Host "폰 접속 주소 (같은 Wi-Fi): http://${ip}:$port" -ForegroundColor Green
Write-Host "종료하려면 Ctrl+C를 누르세요."
python -m http.server $port
