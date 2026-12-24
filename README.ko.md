# Glance TOC

[English](README.md)

Obsidian 데스크톱에서 쓰는 가벼운 Notion 스타일 플로팅 목차입니다. 노트 가장자리의 막대로 지금 읽는 위치를 확인하고, 마우스를 올려 목차를 열고, 제목을 눌러 바로 이동할 수 있습니다.

![Glance TOC 동작 예시](docs/assets/demo.gif)

| 다크 모드 | 라이트 모드 |
| :---: | :---: |
| ![다크 모드 화면](docs/assets/preview-dark.png) | ![라이트 모드 화면](docs/assets/preview-light.png) |

## 주요 기능

- 커서 위치와 상관없이, 스크롤하는 대로 지금 읽는 제목을 강조합니다.
- Live Preview, Source Mode, Reading View에서 모두 동작합니다.
- 분할 창과 별도 창마다 읽는 위치를 따로 추적합니다.
- 여백이 좁으면 막대를 숨겨 본문을 방해하지 않습니다.
- 사용 중인 테마와 Obsidian 언어(한국어, 영어)를 따릅니다.
- 네트워크를 사용하지 않고 노트를 수정하지 않습니다.

## 설치 방법

1. Obsidian에서 **설정 → 커뮤니티 플러그인 → 탐색**을 엽니다.
2. **Glance TOC**를 검색해 설치하고 활성화합니다.

직접 설치하려면 [최신 릴리즈](https://github.com/hluuy/glance-toc/releases/latest)에서 `main.js`, `manifest.json`, `styles.css`를 받아 보관함의 `.obsidian/plugins/glance-toc/` 폴더에 넣습니다. 그다음 Obsidian을 다시 열고 플러그인을 켭니다.

## 사용 방법

노트 가장자리의 막대에 마우스를 올리면 목차가 열립니다. 제목을 누르면 그 위치로 이동합니다.

키보드로 쓰려면 명령 팔레트에서 **Glance TOC: 현재 창의 목차 열기**를 실행하거나 단축키를 지정하세요. 막대가 숨겨진 좁은 창에서도 열립니다.

목차를 열지 않고 이동하려면 **설정 → 단축키**에서 **다음 제목으로 이동**과 **이전 제목으로 이동**에 단축키를 지정하세요.

목차가 열려 있을 때는 이 키를 씁니다.

| 키 | 동작 |
| --- | --- |
| `↑` / `↓` | 이전 또는 다음 제목 |
| `Home` / `End` | 첫 제목 또는 마지막 제목 |
| `Enter` | 선택한 제목으로 이동 |
| `Esc` | 닫기 |

## 설정

막대 위치, 제목 깊이, 강조색, 글자 크기, 제목 간격, 배경 불투명도, 열기·닫기 지연, 현재 제목이 바뀌는 위치를 바꿀 수 있습니다.

![Glance TOC 설정 화면](docs/assets/settings-dark.png)

아래는 강조색, 글자 크기, 제목 간격과 배경 불투명도를 바꾼 예시입니다.

![강조색과 글자 크기, 투명도를 바꾼 목차](docs/assets/preview-custom.png)

## 호환성

- Obsidian 데스크톱 1.16.2 이상이 필요합니다.
- Windows에서 기본, Minimal, AnuPpuccin 테마로 확인했습니다. macOS에서는 아직 확인하지 않았습니다.
- 읽기 모드에서 접힌 섹션 안의 제목을 고르면, 화면에 보이는 가장 가까운 상위 제목으로 이동합니다.

## 의견 보내기

버그를 발견했거나 아이디어가 있다면 [GitHub Issues](https://github.com/hluuy/glance-toc/issues)에 남겨 주세요. 버그라면 Obsidian 버전, 운영체제, 사용 중인 테마를 함께 적어 주시면 도움이 됩니다.

## 더 보기

[변경 이력](CHANGELOG.md)과 [제품 명세서](docs/spec.md)도 참고하세요.

## 라이선스

[MIT](LICENSE) © 2026 hluuy
