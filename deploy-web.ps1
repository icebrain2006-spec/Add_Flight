# GitHub Pages 원클릭 자동 업데이트 배포 스크립트
# 사용: powershell -ExecutionPolicy Bypass -File deploy-web.ps1
# 한 번 배포해 두면 앞으로 코드 수정 후 이 스크립트만 실행하면 폰 앱/PWA가 자동으로 최신 버전으로 업데이트됩니다!
$ErrorActionPreference = 'Stop'
$repoName = 'Add_Flight'

# 1. origin 원격 저장소가 없으면 GitHub에 자동 생성 (public - GitHub Pages 무료 호스팅)
$remotes = git remote
if (-not ($remotes -contains 'origin')) {
  Write-Host "GitHub 저장소($repoName) 생성 및 연결 중..."
  gh repo create $repoName --public --source=. --remote=origin --push
} else {
  Write-Host "GitHub로 최신 코드 푸시 중..."
  git push -u origin master
}

# 2. GitHub Pages 활성화 (master 브랜치 루트)
$owner = (gh api user -q .login).Trim()
Write-Host "GitHub Pages 활성화 확인 중 ($owner/$repoName)..."
try {
  gh api --method POST "repos/$owner/$repoName/pages" -f "source[branch]=master" -f "source[path]=/" | Out-Null
} catch {
  # 이미 활성화된 경우 무시
}

$url = "https://$owner.github.io/$repoName/"
Set-Content -Path "$PSScriptRoot\android\remote_url.txt" -Value $url -Encoding UTF8
Write-Host ""
Write-Host "=== 배포 완료! ===" -ForegroundColor Green
Write-Host "웹/PWA 주소: $url" -ForegroundColor Cyan
Write-Host "안내: 폰 크롬에서 위 주소로 접속 -> 메뉴 -> '홈 화면에 추가'하거나, APK(v2.0.0)를 1회 설치하면 매번 자동 업데이트됩니다."
