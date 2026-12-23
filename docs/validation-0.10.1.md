# Glance TOC 0.10.1 검증 기록

Windows, Obsidian 1.16.2, 설치 프로그램 1.15.1, Node.js 26.13.1에서 임시 보관함과 별도 프로필로 검증했다. 기준선 방식 선택을 없애고 거리 설정 하나로 줄인 버전이다. 목차 창 설정의 측정값은 [0.10.0 기록](validation-0.10.0.md)에 있다.

| 항목 | 결과 |
| --- | --- |
| ESLint, TypeScript, esbuild | 통과 |
| 단위 테스트 | 43개 통과 |
| [앱 인수 검사](accept-0.10.1.json) | 통과 |
| [설정](settings-0.10.1.json) | 저장, 복원, 재실행 통과. 거리 58px에서 편집 화면과 읽기 모드의 제목 정렬 확인 |
| [테마](themes-0.10.1.json) | 세 테마의 밝은 모드와 어두운 모드, 세 보기 통과 |
| [성능](perf-0.10.1.json) | updatePosition P95는 Live Preview 0.3ms, 읽기 모드 0.4ms. 목차 재생성 0회 |

## 설치 검증

`node test/release-smoke.mjs`로 dist/glance-toc-0.10.1.zip의 설치, 비활성화, 재설치와 편집 회귀 17개를 확인했다. 처음에는 Obsidian이 준비되기 전에 workspace를 읽어 4회 실패했다. 준비를 기다리도록 테스트를 고친 뒤 5회 연속 통과했다.

ZIP SHA-256 `241B9E46742812C02445E08B15A8E02D5DFE164D3A94942759B05F418EC00E27`

## 확인할 사항

- 진한 이미지 위에서의 반투명 배경, 실제 마우스와 터치패드, macOS 실기기와 1~2주 실사용은 검증하지 않았다.
