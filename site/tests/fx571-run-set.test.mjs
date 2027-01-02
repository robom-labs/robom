// 「러닝 화면」 설정(571): 웹에서 못 쓰는 줄 숨기기(set-4), 화면 꺼짐 방지를 끄면 운동 그림에서도(set-5), 바꾼 순서 지키기(set-9)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), n90 = read("../ui/js/n90.js"), o90 = read("../ui/js/o90.js"), st = read("../ui/js/strength.js"), me = read("../ui/js/me.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };

// ── set-4 ──
const nog = (RB, app) => new Function("RB", "window", `return ${/window\.NOG9 = (\(\) => .+?);/.exec(o90)[1]};`)(RB, app ? { ReactNativeWebView: {} } : {})();
const rows = (hide) => new Function("n", "row", "swr", "md2", "bz", "S", "SW", "KM1V", "a", "window", "nog", `return ${/run: (\(\) => \(n \? row\("time".+?), mine: /.exec(o90)[1]};`)({ cad: { sounds: [["wood", "나무"]] } }, (i, n) => [n], (i, n) => [n], null, 1, { cd9: {}, km9: {} }, {}, 0, () => "", { FN7: 1 }, () => hide)();
test("웹이 거리를 재지 않는 동안만 숨긴다. 앱 안에서는 늘 보인다", () => {
  assert.equal(nog({ webRun: false }, false), true);
  assert.equal(nog({ webRun: false }, true), false);
  assert.equal(nog({ webRun: true }, false), false, "웹이 거리를 재기 시작하면 저절로 돌아온다");
  assert.equal(nog({}, false), false);
  assert.match(read("../ui-src/a.ts"), /webRun: WEB_RUN_TRACK_ON,/);
});
test("숨기는 줄은 셋, 남는 줄은 셋. 빈 칸이 없다", () => {
  assert.equal(rows(false), "타이머와 지도1km마다 진동자동 일시정지화면 꺼짐 방지출발, 도착 200m 숨기기메트로놈");
  assert.equal(rows(true), "타이머와 지도화면 꺼짐 방지메트로놈");
  assert.match(me, /r\[0\] !== "auto" && r\[0\] !== "buz" \|\| !window\.NOG9 \|\| !NOG9\(\)/);
});

// ── set-5 ──
const wake = (keep) => {
  const w = { ask: 0, off: 0 }, PL = { lk: 0 }, h = [];
  const lock = { addEventListener: (_, f) => h.push(f), release() { w.off++; h.forEach((f) => f()); } };
  const plwk = new Function("PL", "SW", "document", "navigator", "plon", `return ${cut(st, "plwk = () => {", "\n};").slice(7)}\n};`)(PL, { keep }, { hidden: false }, { wakeLock: { request: async () => (w.ask++, lock) } }, () => true);
  return { w, PL, plwk };
};
test("화면 꺼짐 방지를 끄면 운동 그림 화면도 켜 두지 않는다", async () => {
  const off = wake(0), on = wake(1);
  off.plwk(); on.plwk();
  await new Promise((r) => setTimeout(r));
  assert.deepEqual([off.w.ask, off.PL.lk, on.w.ask], [0, 0, 1]);
  // 그 화면을 떠나면 푼다
  const line = /if \(!v && PL\.lk && PL\.lk\.release\) PL\.lk\.release\(\);/.exec(read("../ui/js/p225_da.js"))[0], leave = (v) => new Function("v", "PL", line)(v, on.PL);
  leave(true);
  assert.equal(on.w.off, 0);
  leave(false);
  assert.deepEqual([on.w.off, on.PL.lk], [1, 0]);
  leave(false);
  assert.equal(on.w.off, 1);
});

// ── set-9 ──
const order = (S, hide = false) => {
  const code = cut(n90, "const nom9 =", ", pg3 = ") + ";\n" + cut(n90, "A.n9o3 = (k, i) => {", "\n  };") + "\n  };";
  const o = new Function("S", "window", "NOG9", "A", "toast", "pg3", "save", "sheet9", `${code}\nreturn { sc3, up: (i) => A.n9o3("u", i) };`)(S, { NOG9: 1 }, () => hide, {}, () => {}, () => [["trk"]], () => {}, () => {});
  return { ...o, ids: () => o.sc3().map((x) => x[0]).join() };
};
test("「기록 위로」가 다시 열어도 남는다", () => {
  const S = {}, o = order(S);
  assert.equal(o.ids(), "trk,map,lap,say");
  o.up(2);
  assert.equal(o.ids(), "trk,lap,map,say");
  assert.equal(order(JSON.parse(JSON.stringify(S))).ids(), "trk,lap,map,say");
});
test("바꾼 적 없는 옛 순서는 전처럼 새 순서로", () => {
  assert.equal(order({ sc3: [["trk", 1], ["lap", 1], ["map", 0], ["say", 1]] }).ids(), "trk,map,lap,say");
});
test("지도 줄을 숨긴 동안에는 건너뛰어 한 번에 바뀐다", () => {
  const S = {}, o = order(S, true);
  o.up(2);
  assert.equal(o.ids(), "lap,trk,map,say");
  const T = { sc3: [["map", 1], ["trk", 1], ["lap", 1], ["say", 1]], sc3m: 1 }, q = order(T, true);
  q.up(1);
  assert.equal(q.ids(), "map,trk,lap,say", "보이는 줄의 맨 위면 그대로");
});
