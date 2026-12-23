# Glance TOC

Obsidian 데스크톱의 Live Preview에서 오른쪽 막대에 마우스를 올리면 현재 노트의 목차가 열린다. 스크롤 위치에 따라 현재 제목이 강조된다. 같은 제목이 여러 번 등장해도 선택한 위치로 이동한다.

## v0.1.0 로컬 시험판

테스트 보관함의 `.obsidian/plugins/glance-toc/`에 main.js, manifest.json, styles.css를 넣고 Obsidian을 다시 연 다음 커뮤니티 플러그인 설정에서 Glance TOC를 켠다. 일반 Markdown 탭의 Live Preview를 사용한다.

- 막대에 100ms 머무르면 열리고 영역을 벗어나면 200ms 뒤 닫힌다.
- 명령 팔레트에서 **Glance TOC: 현재 창의 목차 열기**를 실행할 수 있다. 방향키로 항목을 고르고 Enter로 이동하거나 Esc로 닫는다.
- 오른쪽 여백이 20px 미만이면 막대가 숨겨진다. 이때도 명령을 사용할 수 있다.
- 현재 대상은 활성 Live Preview 한 개다. Source Mode, Reading View, 여러 창의 독립적인 목차는 v0.2.0 범위다. 버전 하한 1.16.0과 이름, ID, 작성자는 잠정값이다. MIT 배포 전 저작권자 표기를 확정한다.

## 개발 및 검사

Node.js 24 이상을 사용한다. 일반 빌드는 루트에 main.js를 생성한다. Obsidian과 CodeMirror는 호스트에서 제공하며 번들에 포함한 Lezer 모듈의 라이선스는 main.js 앞에 넣는다.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run accept
```

- `npm run dev`는 변경 사항을 감시한다. 타입 검사는 `npm run build`에서 실행한다.
- `npm run accept`는 별도 보관함에서 [명세서 v3](Glance-TOC-Spec_v3.md)의 T01~T05 주요 경로를 시험한다. [측정값](docs/accept-0.1.0.json)은 합성 포인터 이벤트, 직접 스크롤 및 클릭, 편집기 API를 사용한 결과다. 실제 마우스 동선, 휠과 테마별 시각 검수는 남아 있다.
- `npm run spike`는 [5절 기술 검증](docs/spike.md)을 다시 실행한다.
- 두 앱 시험은 Windows의 Obsidian 설치 프로그램 1.15.1과 사용자 앱 데이터의 obsidian-1.16.2.asar를 사용한다. 실행 파일은 OBSIDIAN_EXE로 지정할 수 있다. 버전을 바꾸려면 test/spike.mjs도 조정한다. obsidian-launcher가 버전 정보를 조회할 수 있다.
- 테스트마다 별도 임시 프로필과 .lab/run-*/GlanceLab이 생성된다. 시험 인스턴스는 종료되며 프로필과 측정 결과는 남는다. .lab의 번들은 시험 문서를 자동 편집하므로 배포하지 않는다. 일반 플러그인은 노트를 수정하거나 외부로 전송하지 않는다.

