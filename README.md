# Glance TOC

Obsidian 데스크톱의 본문 옆 막대에 마우스를 올리면 현재 노트의 목차가 열린다. 커서와 독립적으로 읽는 위치를 강조하고, 같은 이름의 제목도 원문 위치로 구분한다.

## v0.3.0 로컬 시험판

테스트 보관함의 `.obsidian/plugins/glance-toc/`에 main.js, manifest.json, styles.css를 넣는다. Obsidian을 다시 열고 커뮤니티 플러그인 설정에서 Glance TOC를 켠다. 이전 버전에서 업데이트할 때는 먼저 끄고 세 파일을 교체한 뒤 다시 켠다.

- 일반 Markdown 탭의 Live Preview, Source Mode, Reading View에서 사용한다. 분할 창과 별도 창은 각각 스크롤과 강조 상태를 관리한다.
- 기본적으로 막대에 100ms 머무르면 열리고 영역을 벗어나면 200ms 뒤 닫힌다. 선택한 쪽 여백이 20px 미만이면 막대가 숨겨진다.
- 명령 팔레트에서 **Glance TOC: 현재 창의 목차 열기**를 실행한다. 방향키로 항목을 고르고 Enter로 이동하거나 Esc로 닫는다. 막대가 숨겨져도 명령은 동작한다.
- 읽기 모드의 대상이 접혀 있으면 확인 가능한 상위 제목으로 이동한다. 렌더링 위치를 1초 안에 확인할 수 없으면 이동 시도를 중단하고 안내한다. 테마와 Obsidian 버전에 따른 DOM 차이가 영향을 줄 수 있다.

## 설정

**설정 → Glance TOC**에서 변경하면 같은 보관함의 열린 창에 바로 반영된다. 설정은 플러그인 폴더의 data.json에 저장된다. 업데이트할 때 이 파일은 유지한다.

| 항목 | 기본값 | 선택 범위 |
| --- | --- | --- |
| 막대 위치 | 오른쪽 | 왼쪽 또는 오른쪽 |
| 표시할 제목 깊이 | H1–H6 | H1부터 선택한 단계까지 |
| 강조색 | 테마 강조색 | 테마 색을 끄면 직접 색상 선택 |
| 열기·닫기 지연 | 100ms · 200ms | 각각 0~1,000ms, 25ms 단위 |
| 추적 기준선 | 상단에서 24px | 고정 0~200px 또는 본문 높이의 0~50% |

기준선은 현재 제목 판정과 제목 선택 후 정렬에 함께 쓰인다. 비율 방식을 처음 선택하면 15%로 시작한다. 예를 들어 본문 높이가 800px인 창에서는 120px, 400px인 창에서는 60px이 된다. **기본값 복원**은 모든 항목을 초기화한다.

[설정 저장과 재실행 검사](docs/settings-0.3.0.json) · [이전 버전의 검증 범위와 남은 항목](docs/validation-0.2.0.md) · [제품 명세서 v3](Glance-TOC-Spec_v3.md) · [사전 기술 검증](docs/spike.md)

## 개발 및 검사

Node.js 24 이상을 사용한다. 일반 빌드는 루트에 main.js를 생성한다. Obsidian과 CodeMirror는 호스트에서 제공하며 번들에 포함한 Lezer 모듈의 라이선스는 main.js 앞에 넣는다.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run accept
npm.cmd run settings
npm.cmd run perf
```

- `npm run dev`는 변경 사항을 감시한다. 타입 검사는 `npm run build`에서 실행한다.
- `npm run settings`는 동일한 테스트 보관함으로 앱을 세 번 실행한다. 설정 탭의 제어 API로 값을 변경하고, 재실행 후 저장값을 확인하고 기본값을 복원한 다음 다시 실행해 복원 결과를 검증한다. 실제 설정 창의 시각적 검수는 별도다.
- `npm run accept`는 세 모드와 다중 창을 검사한다. `npm run perf`는 Live Preview에서 30초간 스크롤한다. `npm run spike`는 초기 기술 검증을 다시 실행한다.
- 앱 시험은 Windows의 Obsidian 설치 프로그램 1.15.1과 사용자 앱 데이터의 obsidian-1.16.2.asar를 사용한다. 실행 파일은 OBSIDIAN_EXE로 지정할 수 있다. 버전을 바꾸려면 test/spike.mjs도 조정한다. obsidian-launcher가 버전 정보를 조회할 수 있다.
- 테스트마다 별도 임시 프로필과 .lab/run-*/GlanceLab이 생성된다. 시험 인스턴스는 종료되며 프로필과 측정 결과는 남는다. .lab의 번들은 시험 문서를 자동 편집하므로 배포하지 않는다. 일반 플러그인은 노트를 수정하거나 외부로 전송하지 않는다.

버전 하한 1.16.0과 이름, ID, 작성자는 잠정값이다. MIT 배포 전 저작권자 표기를 확정한다.

