// 새 화면(/m/) 톡: 이름을 모르는 사람의 얼굴 자리에 「undefined」가 안 나온다.
//   node --experimental-strip-types --test tests/new-ui-face.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SWAPS } from "../scripts/ui-swaps.mjs";

const mo5 = readFileSync(new URL("../ui/js/mo5.js", import.meta.url), "utf8");
const from = mo5.indexOf("av = (i, s = 36) =>"), body = mo5.slice(from + 5, mo5.indexOf(", nm = (i) =>", from));
const face = (name) => new Function("PP", "ME", "fav_", "nm", `return ${body}`)({ 1: [name] }, { n: "나" }, () => "", () => "러너")(1);

test("이름을 모르면 「러」, 알면 그 이름의 첫 글자", () => {
  assert.ok(from > 0, "mo5.js 의 av 를 못 찾음");
  assert.match(face(""), />러<\/i>$/);
  assert.match(face("김하늘"), />김<\/i>$/);
});

test("시안을 다시 옮겨도 남음: 옮기는 표에도 같은 고침이 있음", () => {
  assert.ok(SWAPS.some((s) => s.op === "text" && s.file === "mo5" && mo5.includes(s.to) && /러너/.test(s.to)));
});
