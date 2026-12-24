# Glance TOC 1.1.0 검증 기록

Windows, Obsidian 1.16.2에서 임시 보관함과 별도 프로필로 검증했다. 다음·이전 제목 이동 명령과 단축키 안내를 추가하고, 노트를 바꾼 뒤 목차에서 제목이 빠지던 문제를 고친 버전이다.

| 항목 | 결과 |
| --- | --- |
| ESLint, TypeScript, esbuild | 통과. 테스트용 코드를 포함한 src 전체 검사 |
| eslint-plugin-obsidianmd 0.4.2 권장 규칙 | 0건 |
| 단위 테스트 | 43개 통과 |
| [앱 인수 검사](accept-1.1.0.json) | 통과. T21(다음·이전 제목 이동)과 노트를 불러오는 중의 목차 갱신 검사 추가 |
| [설정](settings-1.1.0.json) | 저장, 복원, 재실행 통과 |
| [테마](themes-1.1.0.json) | 세 테마의 밝은 모드와 어두운 모드, 세 보기 통과 |
| [성능](perf-1.1.0.json) | updatePosition P95는 Live Preview 0.2ms, 읽기 모드 0.2ms. 목차 재생성 0회 |

## 설치 검증

`node test/release-smoke.mjs`로 dist/glance-toc-1.1.0.zip의 설치, 비활성화, 재설치와 편집 회귀를 확인했다.

ZIP SHA-256 `4E9A570B73BB13A3C6DACFD8C34106BAE2C74F06AFBAE3221C73EF5A223B2C5D`

## 확인하지 않은 사항

- macOS 실기기와 진한 이미지 위에서의 반투명 배경은 검증하지 않았다.
