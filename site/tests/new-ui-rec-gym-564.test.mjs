/** 기록의 러닝과 헬스 두 탭(말씀 564): 러닝 기록은 그대로, 헬스는 헬스끼리. 헬스만 한 사람은 헬스부터 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const src = readFileSync(new URL("../ui/js/gy564.js", import.meta.url), "utf8");
function make(runs, gyms) {
  const seen = [], g = {
    window: {}, TODAY: "2027-01-02", RC: runs, RGY: gyms, Mn: {}, seen,
    document: { querySelector: () => null }, re: () => seen.push("re"), go: (n) => seen.push(n), ic: (n) => `<svg ${n}>`, a: (...z) => `data-a="${z.join("|")}"`,
    pd: (k) => new Date(+k.slice(0, 4), k.slice(5, 7) - 1, +k.slice(8, 10)), dadd: (t, n) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + n),
    iso: (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`,
  };
  g.R = { mile: () => '<section><b class="m5tn">기록</b>러닝 목록</section>' };
  g.A = { ml5: () => seen.push("ml5"), tab: (t) => seen.push(t), tt: (t) => seen.push(t) };
  g.window.ML5 = { sky: () => "", top5: (r, t) => t + r, cntg: () => "0/98", nm: () => "", medal: () => "", left: () => [0] };
  vm.runInContext(src, vm.createContext(g));
  return g;
}
const gym = (d, s, n = "하체", id = "g" + d) => ({ d, n, s, mv: 4, rd: 3, id });

test("처음은 러닝, 헬스를 누르면 헬스만 나온다", () => {
  const g = make([1], [gym("2027-01-02", 1800), gym("2026-12-20", 900, "전신")]);
  g.A.ml5();
  let h = g.R.mile();
  assert.match(h, /러닝 목록/); assert.match(h, /aria-selected="true"[^>]*>러닝</); assert.doesNotMatch(h, /하체/);
  g.A.rgy(1); h = g.R.mile();
  assert.doesNotMatch(h, /러닝 목록/); assert.match(h, /하체/); assert.match(h, /전신/); assert.match(h, /<b>2<\/b><em>회/);
  assert.match(h, /45<small>분/, "최근 30일의 분을 더한다");
});
test("최근 30일보다 오래된 것은 목록에만 있고 셈에는 안 든다", () => {
  const g = make([1], [gym("2027-01-02", 1800), gym("2026-10-01", 3600)]);
  g.A.ml5(); g.A.rgy(1);
  const h = g.R.mile();
  assert.match(h, /<b>1<\/b><em>회/); assert.match(h, /30<small>분/); assert.match(h, /10월 1일/);
});
test("헬스만 한 사람은 헬스부터, 아무것도 없으면 러닝부터", () => {
  const g = make([], [gym("2027-01-02", 1800)]); g.A.ml5(); assert.match(g.R.mile(), /하체/);
  const e = make([], []); e.A.ml5(); assert.match(e.R.mile(), /러닝 목록/);
  e.A.rgy(1); assert.match(e.R.mile(), /첫 헬스/);
});
test("헬스가 많으면 나눠 보이고, 「더 보기」로 모두 나온다", () => {
  const L = [...Array(90)].map((_, i) => gym("2026-12-31", 600, "코어", "g" + i)), g = make([1], L);
  g.A.ml5(); g.A.rgy(1);
  const n = () => (g.R.mile().match(/class="gy5r"/g) || []).length;
  assert.equal(n(), 40); assert.match(g.R.mile(), /더 보기/);
  g.A.gy5m(); assert.equal(n(), 90); assert.doesNotMatch(g.R.mile(), /더 보기/);
});
