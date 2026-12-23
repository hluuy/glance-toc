import { test } from "node:test";
import assert from "node:assert/strict";
import { messages } from "../src/messages.ts";
test("언어와 지역 코드에 따라 한국어 또는 영어 표시", () => {
  for (const lang of ["ko", "ko-KR", "KO_kr"])
    assert.equal(messages(lang).toc, "목차");
  for (const lang of ["en", "en-GB", "ja", "fr", "kok", ""])
    assert.equal(messages(lang).toc, "Table of contents");
});
test("모든 UI 번역 키가 일치하고 빈 값이 없음", () => {
  const ko = messages("ko"),
    en = messages("en");
  assert.deepEqual(Object.keys(ko), Object.keys(en));
  for (const key of Object.keys(en)) {
    assert.ok(ko[key].trim() && en[key].trim());
    assert.doesNotMatch(en[key], /[가-힣]/);
  }
});
