# Troubleshooting & 의사결정 기록

## 2026-11-06 초기 구현
- **결정: 네이티브 APK 대신 HTML5 Canvas PWA**
  - 배경: PC에 Android SDK/Gradle 빌드 환경이 없고, PWA는 폰 크롬에서 "홈 화면에 추가"로 앱처럼 설치·오프라인 실행 가능.
  - 추후 APK가 필요하면 Capacitor 또는 PWABuilder(TWA)로 같은 코드를 감쌀 수 있음.
- **결정: 캐릭터는 하츄핑 "스타일"의 오리지널 캐릭터를 캔버스로 직접 그림**
  - 배경: 원작 캐릭터 이미지는 저작권 대상이므로 사용하지 않음. 이미지 파일 없이 코드로 그려 용량/로딩 문제도 없음.
- **결정: 정답 입력은 4지선다 버튼**
  - 배경: 어린이가 폰에서 키패드 입력보다 쉽게 누를 수 있음. 오답 보기는 ±1, ±10, ±100 등 자릿수 실수를 유도하는 값으로 구성.

## 2026-11-06 APK 빌드 및 안드로이드 구동 트러블슈팅
- **현상 1: d8 NullPointerException (<parameter1> is null)**
  - 원인: JDK 21 컴파일러가 생성한 인터페이스/익명 클래스의 MethodParameters 메타데이터를 d8 34.0.0이 처리하지 못함.
  - 해결: javac 컴파일 시 로컬에 설치된 Java 8(`C:\Program Files\RedHat\java-1.8.0-openjdk-1.8.0.492-1`)을 사용하고, d8 툴 실행 시에는 Java 21 런타임을 사용하도록 `build-apk.ps1` 파이프라인 분리.
- **현상 2: aapt2 -A 애셋 경로 역슬래시 문제**
  - 원인: Windows 환경에서 `aapt2 link -A` 옵션 사용 시 애셋 내부 경로가 `assets/www\index.html`처럼 역슬래시로 저장되어 Android WebView에서 404 발생.
  - 해결: aapt2 링크 단계에서는 assets를 제외하고, 빌드된 APK에 `jar uMf` 명령으로 assets 폴더를 추가하여 표준 슬래시(`/`) 경로 보장.
- **현상 3: Android WebView 초기 구동 시 캔버스 미출력(단색 배경)**
  - 원인: WebView 최초 레이아웃 완료 전 `innerWidth`/`innerHeight`가 0으로 전달되어 캔버스 크기가 0x0으로 설정된 채 유지됨.
  - 해결: `index.html`의 CSS에 `position: fixed; inset: 0`을 지정하고, `game.js`의 `frame()` 루프 첫 시작 시 뷰포트 크기를 감지하여 자동 `resize()`를 호출하도록 보완. 에뮬레이터에서 1081x1921 해상도로 정상 렌더링 확인.

