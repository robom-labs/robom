// 달리는 화면의 말(509): 러너들이 쓰는 말로. 앱 117까지는 옛 이름표로 받아야 셋째 1km를 3km로 재지 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("자유 러닝의 아래 줄은 「현재 1km」, 「1km째」와 「분째」는 어디에도 없다", () => {
  const n = src("ui/js/n90.js");
  assert.match(n, /"마지막 1km" : "현재 1km"/);
  assert.match(n, /"현재 페이스"/);
  for (const f of ["ui/js/n90.js", "ui/js/more.js", "ui/js/train.js"]) assert.doesNotMatch(src(f), /km째|분째|이번 1km/, f);
});

test("「3km 구간」은 앱 118부터 그대로, 그 앞의 앱에는 「3km째」로 보낸다", () => {
  const m = /const far9 = \(n\) => (.+);/.exec(src("ui-src/real-b-more.js"));
  assert.ok(m);
  const far9 = (build, n) => new Function("BX", "n", `return ${m[1]}`)({ app: { build } }, n);
  assert.equal(far9(117, "3km 구간"), "3km째");
  assert.equal(far9(118, "3km 구간"), "3km 구간");
  assert.equal(far9(116, "1km 빠르게"), "1km 빠르게");
});
