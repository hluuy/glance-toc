import { blockCases } from "./block-cases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { outline, plain } from "../src/headings.ts";
test("링크와 강조는 평문으로 표시", () => {
  assert.equal(plain("[[2026-여행|여행]] **계획** `v1`"), "여행 계획 v1");
  assert.equal(plain("[문서](local) [[개요]]"), "문서 개요");
});
test("제목의 이스케이프, 강조, 엔티티와 코드", () => {
  assert.equal(
    plain("1\\. Intro ==강조== ***굵게*** &amp; &#65;"),
    "1. Intro 강조 굵게 & A",
  );
  assert.equal(
    plain("`==변경 없음== &amp;` \\*별\\*"),
    "==변경 없음== &amp; *별*",
  );
});
test("캐시 없이 주석과 블록 수식을 제외하고 줄 번호 보존", () => {
  const text = [
    "# A",
    "%%",
    "# fake",
    "%%",
    "$$",
    "## fake",
    "$$",
    "~~~",
    "%%",
    "~~~",
    "`$$`",
    "## B",
    "%% inline %%",
    "# C",
  ].join("\n");
  assert.deepEqual(
    outline(text).map((h) => [h.line, h.label]),
    [
      [0, "A"],
      [11, "B"],
      [13, "C"],
    ],
  );
});
for (const { name, note, expected } of blockCases) {
  test(name, () => {
    assert.deepEqual(
      outline(note).map((h) => [h.line, h.label]),
      expected,
    );
  });
}
for (const body of [
  "Shell PID is $$ here",
  "format %%d here",
  "    echo $$",
  "> ```sh\n> echo $$\n> ```",
  "1. item\n\n    ```sh\n    echo $$\n    ```",
]) {
  test("편집 중 제목과 줄 번호 유지 / " + body.replaceAll("\n", " "), () => {
    const n = body.split("\n").length;
    const text = ["# A", body, "# B", "text!", "# C"].join("\n\n");
    assert.deepEqual(
      outline(text).map((h) => [h.label, h.line]),
      [
        ["A", 0],
        ["B", n + 3],
        ["C", n + 7],
      ],
    );
  });
}
for (const marker of ["$$", "%%"]) {
  test(marker + " 블록과 닫히지 않은 단독 구분자", () => {
    const text = [
      "# A",
      marker,
      "# hidden",
      marker,
      "# B",
      marker,
      "# hidden again",
    ].join("\n");
    assert.deepEqual(
      outline(text).map((h) => [h.label, h.line]),
      [
        ["A", 0],
        ["B", 4],
      ],
    );
  });
  test(marker + " 코드 속 기호는 본문의 기호와 짝지어지지 않음", () => {
    const text = [
      "# A",
      "literal " + marker + " here",
      "# B",
      "    echo " + marker,
      "# C",
    ].join("\n\n");
    assert.deepEqual(
      outline(text).map((h) => h.label),
      ["A", "B", "C"],
    );
  });
}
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
