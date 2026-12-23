# Glance TOC

[명세서 v3](Glance-TOC-Spec_v3.md) 5절의 데스크톱 기술 검증 단계이다. [실측 결과와 판단](docs/spike.md)을 먼저 확인한다. 기존 플러그인 코드는 사용하지 않았다.

## 로컬 개발

Node.js 24 이상과 npm을 사용한다. Windows PowerShell에서 실행 정책으로 npm.ps1이 차단되면 아래처럼 npm.cmd를 사용한다.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run spike
```

- `npm run dev`는 일반 빌드를 감시한다. 타입 검사는 `npm run build`에서 실행한다.
- 일반 빌드는 루트의 main.js, manifest.json, styles.css로 구성된다. 명령 팔레트의 **Glance TOC: Measure right margin**으로 활성 MarkdownView의 여백을 측정한다. 플로팅 목차 UI는 v0.1.0 작업이다.
- `npm run spike`는 Windows의 기본 설치 경로에 있는 Obsidian 1.15.1 실행 파일과 사용자 앱 데이터 폴더의 obsidian-1.16.2.asar를 사용한다. 실행 파일 경로는 OBSIDIAN_EXE로 지정할 수 있다. 다른 버전은 test/spike.mjs의 버전과 경로를 함께 변경해야 한다. obsidian-launcher는 버전 정보를 조회할 수 있다.
- 스파이크는 별도 임시 프로필과 .lab/run-*/GlanceLab 보관함을 생성한다. 시험용 번들만 이곳에서 자동 실행하며 테스트 인스턴스를 종료한다. 결과는 각 보관함의 result.json과 마지막 성공 시점의 .lab/latest.json에 남는다. 테스트 폴더와 임시 프로필은 자동 삭제하지 않는다.
- 일반 번들은 네트워크 요청, 기록 수집, 파일 저장을 하지 않는다. .lab/main.js는 자동으로 탭과 스크롤을 조작하는 테스트 전용이므로 배포하지 않는다.

이름, ID, 개발 버전 0.0.1, 최소 앱 버전 1.16.0과 작성자 표기는 임시값이다. MIT를 예정하고 있으며 출시 전 저작권자와 지원 하한을 확정한다.

