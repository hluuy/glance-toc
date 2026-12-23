# Glance TOC

[English README](README.md)

Obsidian 데스크톱의 본문 옆 막대에 마우스를 올리면 현재 노트의 목차가 열리는 가벼운 Notion 스타일 플로팅 목차 플러그인입니다. 사이드바를 열거나 본문 너비를 바꾸지 않고도 현재 읽는 위치를 파악하고 원하는 제목으로 바로 이동할 수 있습니다.

![Glance TOC 동작 예시](docs/assets/demo.gif)

| 다크 모드 | 라이트 모드 |
| :---: | :---: |
| ![다크 모드 화면](docs/assets/preview-dark.png) | ![라이트 모드 화면](docs/assets/preview-light.png) |

## 주요 기능

- **커서와 독립적인 위치 추적**: 커서 위치가 아니라 현재 스크롤 위치를 기준으로 읽고 있는 제목을 실시간 강조합니다(프레임당 1회 갱신).
- **세 가지 Markdown 모드 지원**: Live Preview, Source Mode, Reading View 모두에서 동작합니다.
- **분할 창 및 별도 OS 창 독립 관리**: 같은 노트를 여러 창에 열어도 각 창의 스크롤·강조·열림 상태를 따로 유지합니다. Hover Editor, 팝오버, Canvas 카드, 임베드 내부에는 생성되지 않습니다.
- **정확한 제목 추출**: 코드 블록, 인용문, 콜아웃, 목록 내부의 가짜 제목을 제외하고, 중복 제목은 문서 내 원문 위치로 구분하며, 링크와 인라인 마크다운을 깔끔하게 평문화합니다.
- **여백 반응형 막대**: 유효 여백이 20~32px이면 비율에 맞춰 축소하고, 20px 미만이면 자동으로 숨겨 본문 선택과 스크롤바 조작을 방해하지 않습니다.
- **키보드 탐색 지원**: 여백이 좁아 막대가 숨겨진 상태에서도 명령 팔레트나 단축키로 목차를 열고 탐색할 수 있습니다.
- **테마 및 한국어·영어 자동 지원**: Obsidian CSS 변수를 따르며 밝은·어두운 모드(기본, Minimal, AnuPpuccin 검증 완료)와 한국어·영어 자동 전환을 지원합니다.
- **개인정보 보호 및 비파괴 동작**: 네트워크 요청과 사용 기록 수집이 없으며, 사용자 노트를 수정하거나 별도 저장하지 않습니다.

## 설치 방법

### 커뮤니티 플러그인에서 설치 (정식 등록 후)

1. Obsidian에서 **설정 → 커뮤니티 플러그인**을 엽니다.
2. **Glance TOC**를 검색해 설치하고 활성화합니다.

### 수동 설치

1. [GitHub Releases](https://github.com/hluuy/glance-toc/releases)에서 `main.js`, `manifest.json`, `styles.css` 세 파일을 내려받습니다(또는 배포 ZIP 압축 해제).
2. 보관함의 `.obsidian/plugins/glance-toc/` 폴더에 세 파일을 넣습니다.
3. Obsidian을 다시 열고 **설정 → 커뮤니티 플러그인**에서 **Glance TOC**를 켭니다.

> 업데이트할 때는 기존 설정이 저장된 `data.json` 파일을 유지하세요.

## 사용 방법

- 본문 옆 플로팅 막대에 마우스를 올리면 목차 패널이 열립니다(기본 열기 지연 100ms, 닫기 지연 200ms).
- 원하는 제목을 클릭하면 해당 위치로 이동합니다.
- 명령 팔레트에서 **Glance TOC: 현재 창의 목차 열기** (영문: **Glance TOC: Open table of contents**)를 실행하면 막대가 숨겨진 좁은 창에서도 목차를 열 수 있습니다.

### 키보드로 목차 사용하기

현재 읽는 제목은 굵은 글씨와 3×14px 세로 강조선으로, 키보드로 선택한 제목은 테두리로 구분됩니다. 말줄임된 긴 제목에 포커스를 두면 패널 옆에 전체 제목이 표시됩니다.

| 키 | 동작 |
| --- | --- |
| `↑` / `↓` | 이전 또는 다음 제목 선택 |
| `Home` / `End` | 첫 제목 또는 마지막 제목 선택 |
| `Page Up` / `Page Down` | 전체 제목이 표시 영역보다 길 때 목록 스크롤 |
| `Enter` | 선택한 제목으로 이동 후 닫기 |
| `Esc` | 닫고 키보드로 열기 전 포커스로 복귀 |
| `Tab` / `Shift+Tab` | 나머지 제목을 건너뛰고 패널 밖으로 이동 |

## 설정

**설정 → Glance TOC**에서 변경하면 같은 보관함의 열린 창에 즉시 반영되며, 플러그인 폴더의 `data.json`에 저장됩니다.

![Glance TOC 설정 화면](docs/assets/settings-dark.png)

| 항목 | 기본값 | 선택 범위 |
| --- | --- | --- |
| **막대 위치** | 오른쪽 | 왼쪽 또는 오른쪽 |
| **표시할 제목 깊이** | H1–H6 | H1만 ~ H1–H6 |
| **테마 강조색 사용** | 켜짐 | 끄면 사용자 지정 강조색(HEX) 선택 가능 |
| **열기·닫기 지연** | 100ms · 200ms | 각각 0~1,000ms (25ms 단위) |
| **기준선 방식** | 고정 거리 (24px) | 고정 0~200px 또는 본문 높이 비율 0~50%(기본 15%) |
| **모든 설정 초기화** | — | 현재 보관함의 설정을 기본값으로 복원 |

사용자 지정 강조색이 패널 배경과 명암비가 낮으면 원래 색을 유지하면서 짧은 강조선과 현재 막대에 가는 테두리를 추가해 가독성을 확보합니다.

## 호환성 및 알려진 제한 사항

- **데스크톱 전용** (`isDesktopOnly: true`): Obsidian **1.16.0** 이상이 필요합니다.
- **검증된 환경**: Windows, Obsidian 1.16.2에서 기본 테마, Minimal 9.1.4, AnuPpuccin 1.6.1의 밝은·어두운 모드 조합을 검증했습니다. macOS 실기기 검증은 v1.0.0 출시 전 진행 예정입니다.
- **읽기 모드 접힌 섹션**: 대상 제목이 접힌 섹션 안에 있으면 확인 가능한 가장 가까운 상위 제목으로 이동하고 안내를 표시합니다. 지연 렌더링으로 1초 내에 위치를 확인하지 못하면 이동을 중단하고 안내합니다.

## 개발 및 검사

Node.js 24 이상을 사용합니다.

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

- `npm run dev`: 변경 사항 감시 빌드
- `npm run lint`: [Obsidian 공식 ESLint 플러그인](https://github.com/obsidianmd/eslint-plugin) 권장 규칙 검사 (`--max-warnings 0`)
- `npm test`: 단위 테스트 실행
- `npm run accept`, `npm run settings`, `npm run themes`, `npm run perf`: `obsidian-launcher`를 통해 격리된 `.lab/` 보관함에서 실행하는 자동 통합·설정·테마·성능 검사(사용자 보관함 미변경)

## 관련 문서

- [변경 이력 (CHANGELOG)](CHANGELOG.md)
- [v0.9.0 검증 기록](docs/validation-0.9.0.md)
- [제품 명세서 v3](Glance-TOC-Spec_v3.md)
- [강조 방식 비교](docs/focus-comparison.html)

## 라이선스

[MIT](LICENSE) © 2026 hluuy
