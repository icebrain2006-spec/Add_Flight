# 수학핑 APK 빌드 스크립트 (Gradle 없이 Android SDK build-tools로 직접 빌드)
# 사용: powershell -ExecutionPolicy Bypass -File android\build-apk.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$and  = $PSScriptRoot
$sdk  = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "$env:LOCALAPPDATA\Android\Sdk" }
$java8Home = "C:\Program Files\RedHat\java-1.8.0-openjdk-1.8.0.492-1"
$java21Home = "C:\Program Files\Android\openjdk\jdk-21.0.8"
$javac = if (Test-Path "$java8Home\bin\javac.exe") { "$java8Home\bin\javac.exe" } else { "$java21Home\bin\javac.exe" }
$java  = "$java21Home\bin\java.exe"
$env:JAVA_HOME = $java21Home
$env:Path = "$java21Home\bin;$env:Path"
$bt  = "$sdk\build-tools\34.0.0"
$jar = "$sdk\platforms\android-34\android.jar"
$version = (Get-Content "$and\version.txt" -Raw).Trim()     # 예: 1.0.0
$code = [int](($version.Split('.') | ForEach-Object { '{0:D2}' -f [int]$_ }) -join '')

$build = "$and\build"
if (Test-Path $build) { Remove-Item $build -Recurse -Force }
New-Item -ItemType Directory -Force "$build\assets\www", "$build\classes", "$build\dex" | Out-Null

# 1) 웹 게임 파일 복사 (art.js, 새 3D 아이콘 및 원격 자동 업데이트 URL 설정 포함)
Copy-Item "$root\index.html", "$root\yiseo_hero.jpg", "$root\yiseo_sprite.png", "$root\yiseo_walk1.png", "$root\yiseo_walk2.png", "$root\yiseo_plane.png", "$root\yiseo_car.png", "$root\sync.js", "$root\art.js", "$root\farm.js", "$root\game.js", "$root\math_game.js", "$root\racing_game.js", "$root\hanja_game.js", "$root\hanja.js", "$root\words.js", "$root\quiz.js", "$root\icon-192.png", "$root\icon-512.png" "$build\assets\www"
if (Test-Path "$root\sprites") { Copy-Item "$root\sprites" "$build\assets\www\sprites" -Recurse -Force }
if (Test-Path "$and\remote_url.txt") { Copy-Item "$and\remote_url.txt" "$build\assets\www\remote_url.txt" }

# 2) 리소스 컴파일 + 링크
& "$bt\aapt2.exe" compile --dir "$and\res" -o "$build\res.zip"; if ($LASTEXITCODE) { throw 'aapt2 compile 실패' }
& "$bt\aapt2.exe" link -o "$build\base.apk" -I $jar --manifest "$and\AndroidManifest.xml" `
  --min-sdk-version 24 --target-sdk-version 34 `
  --version-code $code --version-name $version "$build\res.zip"; if ($LASTEXITCODE) { throw 'aapt2 link 실패' }
# 주의: aapt2 -A 는 Windows에서 하위 폴더 경로를 'assets/www\game.js'처럼 역슬래시로 저장함 -> jar로 추가
Push-Location $build; & jar uMf "$build\base.apk" assets; Pop-Location

# 3) Java 컴파일 -> dex
$src = Get-ChildItem "$and\src" -Recurse -Filter *.java | ForEach-Object FullName
& $javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath $jar -d "$build\classes" $src; if ($LASTEXITCODE) { throw 'javac 실패' }
$cls = Get-ChildItem "$build\classes" -Recurse -Filter *.class | ForEach-Object FullName
& $java -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --release --min-api 24 --lib $jar --output "$build\dex" $cls; if ($LASTEXITCODE) { throw 'd8 실패' }

# 4) dex 추가 -> 정렬 -> 서명
Push-Location "$build\dex"; & jar uMf "$build\base.apk" classes.dex; Pop-Location
& "$bt\zipalign.exe" -p -f 4 "$build\base.apk" "$build\aligned.apk"; if ($LASTEXITCODE) { throw 'zipalign 실패' }

$ks = "$and\mathping.keystore"
if (-not (Test-Path $ks)) {
  & keytool -genkeypair -keystore $ks -alias mathping -keyalg RSA -keysize 2048 -validity 36500 `
    -storepass mathping -keypass mathping -dname "CN=MathPing, O=Family, C=KR" | Out-Null
}
$out = "$root\dist\MathPing-$version.apk"
New-Item -ItemType Directory -Force "$root\dist" | Out-Null
& "$bt\apksigner.bat" sign --ks $ks --ks-pass pass:mathping --key-pass pass:mathping --out $out "$build\aligned.apk"; if ($LASTEXITCODE) { throw 'apksigner 실패' }
& "$bt\apksigner.bat" verify $out; if ($LASTEXITCODE) { throw '서명 검증 실패' }
Write-Host "완료: $out"
