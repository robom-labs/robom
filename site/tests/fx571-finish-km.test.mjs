// 구간이 여럿인 「10km 대회처럼」도 그 거리에서 끝난다: 휴대폰 웹의 달리는 화면(571). 전에는 계획한 시간(63분)이 되면 거리와 상관없이 끝났다
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../ui/js/n90.js", import.meta.url), "utf8");
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, a); return src.slice(i, j); };
const code = cut("const one1 = () =>", "dst = (s) =>").replace(/,\s*$/, ";");
const nm = readFileSync(new URL("../ui/js/nm374.js", import.meta.url), "utf8");
// 마무리 조깅이 있는 훈련인지(앱-가)와 그때까지의 거리를 묻게 되어 둘을 같이 넣는다. 셈은 그대로
const NM7 = new Function(`return { cool: ${/^\s+cool: (.*),$/m.exec(nm)[1]}, named: ${/^\s+named: (.*),$/m.exec(nm)[1]} };`)();
const make = (Run, X) => new Function("Run", "X", "NM7", "KT", `${code} return { tkm, gkm, fit9 };`)(Run, X, NM7, { k: (e) => (Run.e ? (Run.km * e) / Run.e : 0) });

/** 1초에 한 번 도는 달리는 화면의 끝나는 셈 그대로 */
const run = (sg, tk, pace, o = {}) => {
  const Run = { sg: sg.map((s) => ({ ...s })), e: 0, km: 0, o: {}, nl: 0, ind: 0, ...o }, m = make(Run, { tk });
  Run.T = Run.sg.reduce((a, s) => a + s.m, 0) * 60;
  for (let i = 0; i < 40000; i++) {
    Run.e += 1;
    Run.km = Run.e / pace;
    const K = m.gkm();
    if (K && !m.tkm()) m.fit9(K);
    if (K ? Run.km >= K : Run.e >= Run.T) return Run;
  }
  return null;
};
const RACE = [{ c: "l", m: 7.56, n: "차분하게 시작" }, { c: "t", m: 44.1, n: "대회 페이스로" }, { c: "f", m: 11.34, n: "끝까지 힘내기" }];

test("10km 대회처럼: 느려도 빨라도 10km에서", () => {
  for (const p of [300, 390, 540]) {
    const r = run(RACE, 10, p);
    assert.ok(Math.abs(r.km - 10) < 0.005, `${p}: ${r.km}`);
    assert.ok(Math.abs(r.e - 10 * p) <= 1);
  }
});
test("마지막 구간만 남은 거리만큼 길어지고, 이름에 쓰는 길이는 그대로", () => {
  const r = run(RACE, 10, 540);
  assert.deepEqual(r.sg.slice(0, 2).map((s) => s.m), [7.56, 44.1]);
  assert.equal(r.sg[2].m9, 11.34);
  assert.ok(Math.abs(r.T - 5400) <= 2);
});
test("위치가 없거나 실내면 계획한 시간에, 준비와 마무리가 같이 든 훈련도 시간에", () => {
  for (const o of [{ nl: 1 }, { ind: 1 }]) assert.equal(run(RACE, 10, 540, o).e, 3780);
  assert.equal(run([{ c: "w", m: 10 }, { c: "t", m: 15 }, { c: "c", m: 5 }], 5.2, 300).e, 1800);
});
test("구간이 하나인 거리 목표는 예전 그대로", () => {
  const r = run([{ c: "e", m: 80, n: "편하게" }], 10, 540);
  assert.ok(Math.abs(r.km - 10) < 0.005);
  assert.equal(r.T, 4800);
  assert.equal(r.sg[0].m9, undefined);
});
test("달리는 화면이 이 셈으로 끝낸다", () => {
  assert.match(src, /const K = gkm\(\);\s*if \(K && !tkm\(\)\) fit9\(K\);\s*if \(!Run\.o\.free && \(K \? Run\.km >= K : Run\.e >= Run\.T\)\)/);
});
