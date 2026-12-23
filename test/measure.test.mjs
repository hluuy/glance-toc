import { test } from "node:test";
import assert from "node:assert/strict";
import { preceding, margin } from "../src/measure.ts";
test("서문과 기준선 양쪽의 원문 위치", () => {
  for (const [line, index] of [
    [0, -1],
    [121, 0],
    [607, 1],
    [608, 2],
    [999, 2],
  ])
    assert.equal(preceding([121, 604, 608], line), index);
  assert.equal(preceding([], 24), -1);
});
for (const [gap, hit, h1] of [
  [50, 32, 24],
  [32, 32, 24],
  [31, 31, 23.25],
  [20, 20, 15],
  [19, 0, 0],
  [0, 0, 0],
]) {
  test("T07 고정 및 오버레이 여백 " + gap, () => {
    assert.deepEqual(margin(800, 800 - gap, 12), { gap, hit, h1 });
    assert.deepEqual(margin(800, 800 - gap - 12, 0), { gap, hit, h1 });
  });
}
test("본문이 경계 밖인 경우", () => assert.equal(margin(800, 810, 0).gap, 0));
