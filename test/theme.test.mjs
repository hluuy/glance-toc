import { test } from "node:test";
import assert from "node:assert/strict";
import { needsEdge } from "../src/contrast.ts";
import { centeredInset } from "../src/measure.ts";
test("배경과 유사한 강조색에만 테두리 추가", () => {
  assert(needsEdge("#ffffff", "rgb(250, 250, 250)"));
  assert(needsEdge("#101010", "rgb(20,20,20)"));
  assert(!needsEdge("#000000", "rgb(255, 255, 255)"));
  assert(!needsEdge("#ffeeff", "rgb(15, 15, 15)"));
  assert(!needsEdge("#000000", "rgba(255, 255, 255, 1)"));
  assert(needsEdge("#ffffff", "rgba(0,0,0,.5)"));
});
test("가운데 정렬된 테마의 줄 너비와 최대 너비 적용", () => {
  assert.equal(centeredInset(1000, "40rem", "88%", "auto", 16, 16), 180);
  assert.equal(centeredInset(500, "40rem", "88%", "auto", 16, 16), 30);
  assert.equal(centeredInset(500, "20em", "88%", "auto", 16, 18), 70);
  assert.equal(centeredInset(500, "100%", "100%", "auto", 16, 16), 0);
});
test("알 수 없는 테마 설정에서는 기존 경계 유지", () => {
  for (const line of ["", "0px", "calc(10% - 5px)", "none"])
    assert.equal(centeredInset(600, line, "90%", "auto", 16, 16), 0);
  assert.equal(centeredInset(600, "30rem", "90%", "0", 16, 16), 0);
});
