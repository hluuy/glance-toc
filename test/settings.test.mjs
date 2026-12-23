import { test } from "node:test";
import assert from "node:assert/strict";
import { preferences, defaults, baseline } from "../src/settings.ts";
test("저장값이 없거나 손상된 경우 기본값 사용", () => {
  for (const input of [
    null,
    undefined,
    42,
    {
      depth: "2",
      percent: NaN,
      color: "var(--text-normal)",
      side: "x",
      closeDelay: Infinity,
    },
  ])
    assert.deepEqual(preferences(input), defaults);
});
test("설정 범위와 간격 제한, 미지원 키 제거", () => {
  const p = preferences({
    depth: 7,
    openDelay: -30,
    closeDelay: 264,
    percent: 92,
    pixels: 900,
    color: "#12cD34",
    fontSize: 40,
    spacing: 7,
    opacity: 10,
    unknown: true,
  });
  assert.deepEqual(p, {
    ...defaults,
    openDelay: 0,
    closeDelay: 275,
    percent: 50,
    pixels: 200,
    color: "#12cD34",
    fontSize: 20,
    spacing: 8,
    opacity: 50,
  });
});
test("0ms 및 0px 유지", () => {
  const p = preferences({ openDelay: 0, closeDelay: 0, pixels: 0 });
  assert.equal(p.openDelay + p.closeDelay + baseline(p, 400), 0);
});
test("기준선은 각 창의 높이를 기준으로 계산", () => {
  assert.equal(baseline(defaults, 600), 24);
  const p = preferences({ baseline: "percent" });
  assert.equal(baseline(p, 600), 90);
  assert.equal(baseline(p, 300), 45);
  assert.equal(baseline(defaults, 15), 14);
});
