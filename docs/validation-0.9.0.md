# v0.9.0 출시 후보 검증 기록

Windows, Obsidian 1.16.2, 설치 프로그램 1.15.1, Node.js 26.13.1 환경의 격리된 테스트 보관함(`.lab/`)에서 수행했다. 사용자 보관함은 변경하지 않았다.

## 자동 검증 요약

| 검사 항목 | 결과 | 근거 파일 |
| --- | --- | --- |
| GitHub Actions CI (`ci.yml`) | 통과 (33초, Node.js 24) | GitHub Run `51278978470` |
| 공식 ESLint (`eslint-plugin-obsidianmd`) | 오류 0, 경고 0 | `npm run lint` |
| 단위 테스트 | 20 / 20 통과 | `npm test` |
| TypeScript 타입 검사 및 esbuild 빌드 | 통과 | `npm run build` |
| 통합 인수 테스트 (`accept`) | 통과 (39초) | [accept-0.9.0.json](accept-0.9.0.json) |
| 설정 저장·복원·재실행 (`settings`) | 통과 (13초) | [settings-0.9.0.json](settings-0.9.0.json) |
| 테마·다국어 18개 조합 (`themes`) | 통과 (40초) | [themes-0.9.0.json](themes-0.9.0.json) |
| 30초 장문 성능 벤치마크 (`perf`) | 통과 (36초) | [perf-0.9.0.json](perf-0.9.0.json) |

## 성능 실측 결과 (`perf-0.9.0.json`)

Live Preview에서 제목 500개, 본문 1만 줄의 문서를 30초간 연속 스크롤했다.

| 지표 | 실측 |
| --- | ---: |
| 위치 갱신 표본 수 | 1,803개 |
| 위치 갱신 처리 시간 P95 | 0.10ms |
| 스크롤 중 여백 재측정 | 0회 |
| 제목 목록 재생성 | 0회 |
| 서문·중간·끝 페이드(T20) | 모두 통과 |

전체 앱 렌더링 시간이 아니라 플러그인의 위치 갱신 동기 처리 시간이다.

## 테마 및 다국어 검증 (`themes-0.9.0.json`)

기본 테마, Minimal 9.1.4, AnuPpuccin 1.6.1 × 밝은 모드(영어)·어두운 모드(한국어) × Live Preview·Source Mode·Reading View의 18개 조합 모두 `verified: true`를 확인했다.

## 배포 패키지 검증

`dist/glance-toc-0.9.0.zip` 내부 구조(`glance-toc/main.js`, `glance-toc/manifest.json`, `glance-toc/styles.css`, `data.json` 제외)와 루트 빌드 산출물 간 SHA-256 해시 일치를 확인했다.

## 출시 전 남은 수동 검증 사항

자동 테스트 통과는 정식 출시 검증 완료를 의미하지 않으며, v1.0.0 정식 공개 전 아래 항목의 실제 확인이 필요하다.

- macOS 실기기 검증
- 실제 마우스·터치패드 조작 및 OS 확대율·다양한 글꼴 비교
- 메모리 누수 정밀 검사(DevTools 힙 스냅샷)
- 복잡한 다중 접힘 구조, Canvas·팝오버·임베드 조합 수동 확인
- 인수 테스트 T01~T20 잔여 수동 항목
- 1~2주 실사용 검증
