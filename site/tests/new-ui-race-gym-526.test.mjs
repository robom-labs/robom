// 말씀 526: 대회 날과 접수를 나눠 적기, 시도 여러 곳, 서서만
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const R = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));

test("접수는 날짜로 적고 남은 날은 따로 적는다", () => {
  const src = cut(R("ui/js/rc5.js"), "const mdk = ", ", ap5 = ");
  const day = (k) => Math.round((Date.parse(k) - Date.parse("2027-01-01")) / 864e5);
  const f = (x, s) => new Function("rst", "diff", `${src}; return rap5;`)(() => [s], day)(x);
  assert.deepEqual(f({ e: "2027-01-08" }, "open"), ["접수 1월 8일까지", "7일 남음", "hot"]);
  assert.deepEqual(f({ e: "2027-01-16" }, "open"), ["접수 1월 16일까지", "15일 남음", "op"]);
  assert.deepEqual(f({ e: "2027-01-01" }, "open"), ["접수 오늘까지", "오늘 마감", "hot"]);
  assert.deepEqual(f({ o: "2027-01-05" }, "soon"), ["접수 1월 5일부터", "4일 뒤 시작", ""]);
  assert.equal(f({}, "tbd")[0], "접수일 미정");
  assert.equal(f({ d: "2027-02-01" }, "end")[0], "접수 마감");
  assert.match(R("ui/js/rc5.js"), /rcd5">대회일</);
});

test("시도를 여러 곳 고르면 목록과 지도가 함께 거르고, 코스와 모임의 지역은 안 바뀐다", () => {
  const o = R("ui/js/o90.js"), g = R("ui/js/rg207.js");
  assert.match(o, /w\.slice\(3\)\.split\(","\)/);
  assert.match(g, /if \(rc\(\)\) S\.rg7\.rs = [^;]+; else Z7\.k = k;/);
  assert.match(R("ui-pc/js/pc241_fn.js"), /q\.region\.split\(','\)/);
});

test("서서만에는 눕거나 엎드리는 동작이 없다", () => {
  const s = R("ui/js/strength.js"), L = new Function(`${cut(s, "const FLR = ", ", flr = ")}; ${cut(s, "const SDL = ", "const sdl = ")}; return [FLR, SDL];`)();
  // 571: 사이드 레그 레이즈는 그림도 말도 서서 하는 동작이라 눕는 동작에서 뺐다(10 -> 9)
  assert.equal(L[0].length, 9);
  assert.ok(!L[0].includes("sideleg"));
  for (const [k, v] of Object.entries(L[1])) { assert.ok(v.length > 3, k); assert.deepEqual(v.filter((m) => L[0].includes(m)), [], k); }
  for (const f of ["ui/js/st222.js", "ui/js/r90.js", "ui/js/tr5.js"]) assert.match(R(f), /sdb\(\)/, f);
  assert.match(R("ui-pc/js/pc257_gym.js"), /gy_fs\|/);
});
