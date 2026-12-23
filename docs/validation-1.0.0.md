# Glance TOC 1.0.0 검증 기록

Windows, Obsidian 1.16.2, 설치 프로그램 1.15.1, Node.js 26.13.1에서 임시 보관함과 별도 프로필로 검증했다. 플러그인 동작은 0.10.2와 같고 버전과 배포 문서만 바뀌었다.

| 항목 | 결과 |
| --- | --- |
| ESLint, TypeScript, esbuild | 통과 |
| 단위 테스트 | 43개 통과 |
| [앱 인수 검사](accept-1.0.0.json) | 통과 |
| [설정](settings-1.0.0.json) | 저장, 복원, 재실행 통과 |
| [테마](themes-1.0.0.json) | 세 테마의 밝은 모드와 어두운 모드, 세 보기 통과 |
| [성능](perf-1.0.0.json) | updatePosition P95는 Live Preview 0.2ms, 읽기 모드 0.3ms. 목차 재생성 0회 |

## 설치 검증

`node test/release-smoke.mjs`로 dist/glance-toc-1.0.0.zip의 설치, 비활성화, 재설치와 편집 회귀 17개를 확인했다.

ZIP SHA-256 `6E2EB351B2EC3AF784A50839EC93DEAC0A9AF09F0C6FB0AA5CBC16E2182D235B`

## 직접 확인

- 사용자가 개발 버전에서 마우스, 트랙패드와 읽기 모드 동작을 확인했다.
- 막대가 스크롤바와 가까워진 뒤 스크롤바 조작에도 문제가 없다고 확인했다.

## 확인하지 않은 사항

- macOS 실기기와 진한 이미지 위에서의 반투명 배경은 검증하지 않았다.
