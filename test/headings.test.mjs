import { test } from "node:test";
import assert from "node:assert/strict";
import { outline, plain } from "../src/headings.ts";
test("링크와 강조는 평문으로 표시", () => {
  assert.equal(plain("[[2026-여행|여행]] **계획** `v1`"), "여행 계획 v1");
  assert.equal(plain("[문서](local) [[개요]]"), "문서 개요");
});
test("편집 중 중복 및 본문 범위 유지", () => {
  const doc = [
    "---",
    "title: a",
    "---",
    "# 개요",
    "> # 인용",
    "~~~",
    "# 코드",
    "~~~",
    "- 항목",
    "  ## 목록",
    "",
    "## 개요",
    "마지막",
    "===",
  ];
  assert.deepEqual(
    outline(doc.join("\n")).map((h) => [h.line, h.label]),
    [
      [3, "개요"],
      [11, "개요"],
      [12, "마지막"],
    ],
  );
});
test("캐시에서 목록과 인용 제외", () => {
  const pos = (line) => ({ start: { line }, end: { line } });
  const headings = [0, 1, 2].map((line) => ({
    level: 1,
    heading: "본문",
    position: pos(line),
  }));
  assert.deepEqual(
    outline("# 본문\n> # 인용\n- # 목록", {
      headings,
      sections: [{ type: "list", position: pos(2) }],
    }).map((h) => h.line),
    [0],
  );
});
