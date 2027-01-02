// 대회 알림, 날씨, 배지(571): 보내는 곳이 없는 「접수 알림」은 보이지 않는다, 눈이 그친 길도 비가 그친 길처럼 얼고 젖는다, 비(mm)와 눈(cm)은 더하지 않는다,
// 오늘의 최저와 최고는 하루 전체, 아주 추운 날은 마스크를 써도 넥워머가 글에 남는다, 모자란 거리는 0km 로 적지 않는다. 빌드 없이 돈다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const text = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return src.slice(a, b); };
const today = text("ui/js/today.js"), sky = text("ui/js/sky.js"), real = text("ui-src/real-a.js");

test("대회: 보내는 곳이 없는 접수 알림 단추가 휴대폰과 PC 어디에도 없고, 내 대회에 추가는 그대로", () => {
  const files = ["ui/js/explore.js", "ui/js/rc5.js", "ui-src/real-a-late.js", "ui-pc/js/pc257_race.js"];
  for (const file of files) assert.doesNotMatch(text(file), /접수 알림"|접수 알림<|내년에 알|접수 열리면|알림 켜짐|알림 켬|data-do="r_al/, file);
  assert.match(text("ui/js/rc5.js"), /aria-label="내 대회에 추가"/);
  assert.match(text("ui-pc/js/pc257_race.js"), />내 대회에 추가<\/button>/);
  // 이미 누른 것은 읽히고 남는다(보내는 곳이 생기면 다시 쓴다)
  assert.match(text("ui-src/real-a-late.js"), /const rmine = \(x\) => S\.races\.includes\(x\.n\) \|\| \(S\.rn \|\| \[\]\)\.includes\(x\.n\);/);
});

const hour = (h, o = {}) => ({ h, H: h % 24, day: h >= 24 ? 1 : 0, t: -3, mm: 0, sn: 0, pp: 0, w: 2, cl: 0, ...o });
const stof = (W) => new Function("W", "dusty", `${cut(today, "const stof = ", "function WIN(")} return stof;`)(W, () => false);

test("눈이 그친 뒤도 비가 그친 뒤와 같다: 영하면 14시간까지 얼고, 영상이면 4시간까지 젖어 있다", () => {
  for (const k of ["mm", "sn"]) {
    const say = (t, last, h) => { const W = [...Array(48)].map((_, i) => hour(i, { t, ...(i === last ? { [k]: 3 } : {}) })); return stof(W)(W[h]); };
    assert.equal(say(-3, 23, 32), "ice", `${k} 밤 11시, 다음 날 8시 영하 3도`);
    assert.equal(say(-3, 23, 37), "good", `${k} 14시간 뒤`);
    assert.equal(say(4, 8, 10), "wet", `${k} 두 시간 뒤 영상 4도`);
    assert.equal(say(4, 8, 12), "good", `${k} 네 시간 뒤`);
  }
  const W = [...Array(48)].map((_, i) => hour(i));
  assert.equal(stof(W)(W[10]), "good", "아무것도 안 옴");
});

const wet = (x) => x.mm || x.sn || 0, isn = (x) => !!x.sn;
const half = new Function("wet", "isn", "hk", `${cut(real, "const half = ", "  const rows = [];")} return half;`)(wet, isn, (x) => (x.sn ? "n" : x.mm ? "r" : "s"));

test("10일 줄: 비 8mm 뒤 눈 9cm 는 17cm 가 아니라 눈 9cm", () => {
  const rain = [0, 1, 2, 3].map((h) => hour(h, { mm: 2, pp: 90 })), snow = [4, 5, 6].map((h) => hour(h, { sn: 3, pp: 90 }));
  assert.deepEqual(half([...rain, ...snow]), ["n", 90, "9cm"]);
  assert.deepEqual(half([...rain, hour(5, { sn: 1, pp: 60 })]), ["r", 90, "8mm"]);
  assert.deepEqual(half(snow), ["n", 90, "9cm"]);
  assert.deepEqual(half([hour(1), hour(2)]), ["s", 0]);
});

test("오늘의 최저와 최고는 지난 시간까지 하루 전체로 셈한다(10일 줄, 오늘 카드, 기온 칸, PC)", () => {
  assert.match(real, /all = day\(k\), L = all\.filter\(\(x\) => i \|\| x\.H >= SK\.n0\).*T = all\.map\(\(x\) => x\.t\);/);
  const W = [...Array(48)].map((_, h) => hour(h, { t: h % 24 === 7 ? -9 : h % 24 === 14 ? -4 : -7 })), SK = { n0: 20, h: 20 };
  const line = cut(sky, "const skval = ", "const thead = ");
  const v = new Function("W", "SK", "chill", `${line} return skval();`)(W, SK, (t) => t);
  assert.deepEqual([v.lo, v.hi], [-9, -4]);
  const range = /dayRange:(d=>\{.*\}),\n/.exec(text("ui-pc/js/pc241_today.js"))[1];
  assert.deepEqual(new Function("X", `return ${range}`)({ wx: () => W, wxNow: () => 20 })(0), { lo: -9, hi: -4 });
  assert.match(sky, /function twoday\(\) \{[\s\S]{0,200}t = W\.filter\(\(x\) => x\.day === d\)\.map\(\(x\) => x\.t\)/);
});

test("옷차림: 미세먼지 날의 옷은 그림과 같다. 아주 추운 날은 마스크와 넥워머를 함께", () => {
  const src = text("ui/js/look.js"), GEAR = new Function(`${cut(src, "const GEAR = ", "const TH4 = ")} return GEAR;`)();
  for (const g of ["f", "m"]) {
    const names = GEAR.frzd(g).map((q) => q[0]);
    for (const n of ["KF 마스크", "넥워머", "비니", "겨울 장갑"]) assert.ok(names.includes(n), `${g} ${n}`);
    for (const k of ["hotd", "mildd", "coldd"]) assert.ok(!GEAR[k](g).some((q) => q[0] === "넥워머"), k);
  }
  // PC 첫 화면은 신발을 뺀 여섯 가지까지 적는다(마스크를 쓰면 여섯)
  assert.match(text("ui-pc/js/pc257_home.js"), /filter\(z=>!\/러닝화\/\.test\(z\.n\)\)\.slice\(0,6\)/);
});

test("배지: 모자라면 남은 거리는 0이 아니고, 적힌 만큼 뛰면 받는다", () => {
  const src = text("ui/js/ml5.js"), k1 = new Function(`const c0 = (n) => n.toLocaleString("en-US"), ${/k1 = \(n\) => .*?(?=, hm5)/.exec(src)[0]}; return k1;`)();
  const say = new Function("k1", `${/const up1 = .*/.exec(src)[0]} return lk1;`)(k1);
  assert.equal(say(5 - 4.99), "0.1km 남음");
  assert.equal(say(5 - 4.87), "0.2km 남음");
  assert.equal(say(10 - 9.7), "0.3km 남음", "소수 셈의 끝자리에 속지 않는다");
  assert.equal(say(5), "5km 남음");
  assert.equal(say(42.195 - 40), "2.2km 남음");
  assert.match(src, /v5\(u5\(id, Z\) === "km" \? up1\(rem\(id, Z\)\) : rem\(id, Z\), u5\(id, Z\)\)/, "기록 머리글의 다음 배지까지도 같은 셈");
  for (let n = 1; n <= 500; n += 1) assert.ok(parseFloat(say(n / 100)) >= n / 100 - 1e-9, `${n / 100}km`);
});
