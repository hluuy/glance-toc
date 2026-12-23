# Glance TOC 1.0.1 검증 기록

Windows, Obsidian 1.16.2, 설치 프로그램 1.15.1, Node.js 26.13.1에서 임시 보관함과 별도 프로필로 검증했다. 커뮤니티 플러그인 자동 검토에서 나온 오류와 경고를 고친 버전이며 동작은 1.0.0과 같다.

| 항목 | 결과 |
| --- | --- |
| ESLint, TypeScript, esbuild | 통과. 테스트용 코드를 포함한 src 전체 검사 |
| eslint-plugin-obsidianmd 0.4.2 권장 규칙 | 0건. 1.0.0에서는 자동 검토와 같은 10건이 재현됨 |
| 단위 테스트 | 43개 통과 |
| [앱 인수 검사](accept-1.0.1.json) | 통과 |
| [설정](settings-1.0.1.json) | 저장, 복원, 재실행 통과 |
| [테마](themes-1.0.1.json) | 세 테마의 밝은 모드와 어두운 모드, 세 보기 통과 |
| [성능](perf-1.0.1.json) | updatePosition P95는 Live Preview 0.1ms, 읽기 모드 0.2ms. 목차 재생성 0회 |
| 긴 제목 표시창 위치 | 창 크기, 좌우 배치, 위아래 표시를 조합한 8가지에서 1.0.0과 동일 |

## 설치 검증

`node test/release-smoke.mjs`로 dist/glance-toc-1.0.1.zip의 설치, 비활성화, 재설치와 편집 회귀 17개를 확인했다.

ZIP SHA-256 `C69099EF7DCE186369E69B226F243AE9AE910F531D39F75AD6486F59B7AB527F`

## 확인하지 않은 사항

- macOS 실기기와 진한 이미지 위에서의 반투명 배경은 검증하지 않았다.
