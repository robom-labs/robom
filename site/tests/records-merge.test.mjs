// ⑱-7 기록 시험: 수기 · [했어요] 채움 · 합치기 경계 · 풀기 기억 · "이 훈련 했어요?" · 내 수준 다시 계산 · 이어 가기(⑱-2).
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const R = await import("../lib/records/index.ts");
const L = await import("../lib/records/relevel.ts");
const { paceSetFor10k } = await import("../lib/plan-engine/paces.ts");

const TODAY = "2026-12-11";
const memStore = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
};
const T0 = Date.UTC(2026, 11, 11, 10, 0, 0);
const rec = (over) => ({ id: over.id, date: TODAY, km: 5, sec: 1800, at: 1, from: "timer", origin: "timer", kind: "run", startAt: T0, ...over });

// ── 1. 수기 ──
test("수기: 달리기 · 걷기 · 근력이 맞으면 통과", () => {
  const run = R.manualEntry({ kind: "run", date: TODAY, time: "30:00", km: "5", feel: "right" }, TODAY);
  assert.equal(run.ok, true);
  assert.equal(run.paceSec, 360);
  assert.equal(run.feel, "right");
  const walk = R.manualEntry({ kind: "walk", date: TODAY, time: "40" }, TODAY);
  assert.equal(walk.ok, true);
  assert.equal(walk.km, 0);
  assert.equal(walk.paceSec, null);
  const gym = R.manualEntry({ kind: "strength", date: TODAY, time: "15", moves: "8", sets: "2" }, TODAY);
  assert.equal(gym.ok, true);
  assert.deepEqual(gym.strength, { moves: 8, sets: 2 });
  assert.equal(gym.sec, 900);
});

test("수기: [몇 바퀴] = 400m × N", () => {
  const laps = R.manualEntry({ kind: "run", date: TODAY, time: "12:00", laps: "10" }, TODAY);
  assert.equal(laps.ok, true);
  assert.equal(laps.km, 4);
  assert.equal(laps.laps, 10);
});

test("수기: 틀린 입력은 오류 한 줄", () => {
  const E = R.MANUAL_ERROR;
  const cases = [
    [{ kind: "swim", date: TODAY, time: "30" }, E.kind],
    [{ kind: "run", date: "2026-12-12", time: "30" }, E.date],
    [{ kind: "run", date: "2026-13-40", time: "30" }, E.date],
    [{ kind: "run", date: TODAY, time: "abc" }, E.time],
    [{ kind: "run", date: TODAY, time: "0:30" }, E.timeRange],
    [{ kind: "run", date: TODAY, time: "30", km: "오" }, E.km],
    [{ kind: "run", date: TODAY, time: "30", km: "0.05" }, E.kmRange],
    [{ kind: "run", date: TODAY, time: "5", km: "5" }, E.fast],
    [{ kind: "run", date: TODAY, time: "30", km: "5", laps: "3" }, E.both],
    [{ kind: "run", date: TODAY, time: "30", laps: "0" }, E.laps],
    [{ kind: "walk", date: TODAY, time: "20", km: "5" }, E.walkFast],
    [{ kind: "walk", date: TODAY, time: "300", km: "5" }, E.walkSlow],
    [{ kind: "strength", date: TODAY, time: "15", moves: "", sets: "2" }, E.moves],
    [{ kind: "strength", date: TODAY, time: "15", moves: "8", sets: "30" }, E.sets],
    [{ kind: "strength", date: TODAY, time: "400", moves: "8", sets: "2" }, E.strengthTime],
  ];
  for (const [form, error] of cases) {
    const got = R.manualEntry(form, TODAY);
    assert.equal(got.ok, false, JSON.stringify(form));
    assert.equal(got.error, error, JSON.stringify(form));
    assert.ok(!got.error.includes("\n"));
  }
});

test("수기: 저장하면 기기 기록에 종류 · 출처 · 블록이 실리고 다시 읽혀요(0km 근력 포함)", () => {
  const store = memStore();
  const gym = R.addManual({ kind: "strength", date: TODAY, time: "15", moves: "8", sets: "2", blockId: "b-gym" }, TODAY, store, 5);
  assert.equal(gym.ok, true);
  const run = R.addManual({ kind: "run", date: TODAY, time: "30:00", km: "5", feel: "easy" }, TODAY, store, 6);
  assert.equal(run.ok, true);
  const bad = R.addManual({ kind: "run", date: TODAY, time: "x" }, TODAY, store, 7);
  assert.equal(bad.ok, false);
  const log = R.readLog(store);
  assert.equal(log.length, 2);
  const g = log.find((item) => item.kind === "strength");
  assert.equal(g.km, 0);
  assert.equal(g.origin, "manual");
  assert.equal(g.blockId, "b-gym");
  assert.deepEqual(g.strength, { moves: 8, sets: 2 });
  assert.equal(log.find((item) => item.kind === "run").feeling, "easy");
  // 옛 기록(종류 없음)은 0km 를 여전히 버려요
  assert.equal(R.parseLog(JSON.stringify({ runs: [{ id: "x", date: TODAY, km: 0, sec: 60, from: "quick", at: 1 }] })).length, 0);
});

// ── [했어요] 채움 ──
test("[했어요]: 계획 블록에서 값을 채우고, 고쳐서 저장할 수 있어요", () => {
  const block = { id: "b1", kind: "run", title: "이지런", min: 40, workout: { mode: "run", kind: "easy", min: 40, level: 4, steps: [{ kind: "easy", min: 40, effort: 1 }], source: "fit" } };
  const plain = R.formFromBlock(block, TODAY);
  assert.deepEqual(plain, { kind: "run", date: TODAY, time: "40:00", km: "", blockId: "b1" });
  const paces = paceSetFor10k(60 * 60);
  const filled = R.formFromBlock(block, TODAY, paces);
  assert.equal(filled.time, "40:00");
  const easy = (paces.easy[0] + paces.easy[1]) / 2;
  assert.ok(Math.abs(Number(filled.km) - 2400 / easy) < 0.011, filled.km);
  const edited = R.manualEntry({ ...filled, km: "6.0", feel: "hard" }, TODAY);
  assert.equal(edited.ok, true);
  assert.equal(edited.km, 6);
  assert.equal(edited.blockId, "b1");
  const gym = R.formFromBlock({ id: "b2", kind: "strength", title: "근력", min: 15, moves: [{ moveId: "a", sets: 2, restSec: 30 }, { moveId: "b", sets: 3, restSec: 30 }] }, TODAY);
  assert.deepEqual(gym, { kind: "strength", date: TODAY, time: "15", moves: "2", sets: "3", blockId: "b2" });
  assert.equal(R.manualEntry(gym, TODAY).ok, true);
  assert.equal(R.formFromBlock({ id: "b3", kind: "rest", title: "쉬기", min: 0 }, TODAY), null);
  assert.equal(R.formFromBlock({ id: "b4", kind: "walk", title: "걷기", min: 30 }, TODAY).kind, "walk");
});

// ── 2. 합치기 ──
const watch = (over) => rec({ id: "w", from: "watch", origin: "watch", hrAvg: 158, hrMax: 176, cadence: 176, elevGainM: 12, ...over });

test("합치기: 시작 차이 9분 59초는 묶고 10분 1초는 따로", () => {
  const t = rec({ id: "t", sec: 3600 });
  const near = R.mergeLog([t, watch({ startAt: T0 + 599_000, sec: 3600 })]);
  assert.equal(near.length, 1);
  assert.equal(near[0].merged, true);
  const far = R.mergeLog([t, watch({ startAt: T0 + 601_000, sec: 3600 })]);
  assert.equal(far.length, 2);
});

test("합치기: 겹침 69%는 따로, 71%는 묶음(긴 쪽 기준)", () => {
  const t = rec({ id: "t", sec: 1000 });
  assert.equal(R.mergeLog([t, watch({ sec: 690 })]).length, 2);
  assert.equal(R.mergeLog([t, watch({ sec: 710 })]).length, 1);
  assert.equal(R.mergeLog([t, watch({ sec: 700 })]).length, 2); // 70% 딱은 "넘게"가 아님
});

test("합치기: 뼈대는 타이머, 심박 · 발걸음 · 고도는 워치", () => {
  const splits = [{ sec: 300, elev: 0 }];
  const [card] = R.mergeLog([rec({ id: "t", km: 4.85, sec: 1800, splits, blockId: "b1" }), watch({ km: 4.9, sec: 1841, startAt: T0 - 60_000 })]);
  assert.equal(card.run.id, "t");
  assert.equal(card.run.sec, 1800);
  assert.equal(card.run.km, 4.85);
  assert.equal(card.run.blockId, "b1");
  assert.deepEqual(card.run.splits, splits);
  assert.equal(card.run.hrAvg, 158);
  assert.equal(card.run.cadence, 176);
  assert.equal(card.run.elevGainM, 12);
  assert.equal(card.distanceChoice, null);
  assert.ok(card.overlap > 0.96 && card.overlap < 0.97);
});

test("합치기: 거리 3% 경계 — 3%는 그대로, 넘으면 [워치 거리로] 제안", () => {
  const exact = R.mergeLog([rec({ id: "t", km: 5 }), watch({ km: 5.15 })])[0];
  assert.equal(exact.distanceChoice, null);
  const over = R.mergeLog([rec({ id: "t", km: 5 }), watch({ km: 5.16 })])[0];
  assert.equal(over.distanceChoice.using, "timer");
  assert.equal(over.run.km, 5);
  const chosen = R.mergeLog([rec({ id: "t", km: 5, kmFrom: "watch" }), watch({ km: 5.16 })])[0];
  assert.equal(chosen.distanceChoice.using, "watch");
  assert.equal(chosen.run.km, 5.16);
});

test("합치기: [따로 두기] 뒤에는 다시 묶지 않고, [워치 거리로]는 저장돼요", () => {
  const store = memStore();
  const t = R.addRecord({ date: TODAY, km: 5, sec: 1800, from: "timer", origin: "timer", kind: "run", startAt: T0 }, store, 1);
  const w = R.addRecord({ date: TODAY, km: 5.3, sec: 1800, from: "watch", origin: "watch", kind: "run", startAt: T0 + 30_000, hrAvg: 150 }, store, 2);
  assert.equal(R.mergeLog(R.readLog(store)).length, 1);
  assert.equal(R.chooseWatchDistance(t.id, true, store), true);
  assert.equal(R.mergeLog(R.readLog(store))[0].run.km, 5.3);
  assert.equal(R.keepApart(t.id, w.id, store), true);
  const cards = R.mergeLog(R.readLog(store));
  assert.equal(cards.length, 2);
  assert.ok(cards.every((card) => !card.merged));
  assert.equal(R.readLog(store).find((run) => run.id === t.id).kmFrom, undefined);
  // 새 워치 기록은 여전히 묶일 수 있어요
  R.addRecord({ date: TODAY, km: 5, sec: 1800, from: "watch", origin: "watch", kind: "run", startAt: T0 }, store, 3);
  assert.equal(R.mergeLog(R.readLog(store)).filter((card) => card.merged).length, 1);
});

test("합치기: 타이머 둘 · 워치 둘은 서로 묶지 않고, 타이머 하나엔 워치 하나", () => {
  assert.equal(R.mergeLog([rec({ id: "t1" }), rec({ id: "t2" })]).length, 2);
  const cards = R.mergeLog([rec({ id: "t" }), watch({ id: "w1" }), watch({ id: "w2", startAt: T0 + 120_000 })]);
  assert.equal(cards.length, 2);
  assert.equal(cards.find((card) => card.merged).watch.id, "w1");
  // 시작 시각이 없는 옛 기록은 묶지 않아요
  assert.equal(R.mergeLog([rec({ id: "t", startAt: undefined }), watch({})]).length, 2);
});

test("같은 파일 두 번 = 지문 하나", () => {
  const store = memStore();
  const summary = { source: "gpx", creator: null, startIso: new Date(T0).toISOString(), date: TODAY, km: 5, sec: 1800, elapsedSec: 1800, paceSec: 360, splits: [], hrAvg: null, hrMax: null, cadence: null, elevGainM: null, line: [] };
  assert.equal(R.addImported(summary, "h1", store, 1).duplicate, false);
  assert.equal(R.addImported(summary, "h1", store, 2).duplicate, true);
  assert.equal(R.readLog(store).length, 1);
  assert.equal(R.mergeLog([watch({ id: "a", hash: "h" }), watch({ id: "b", hash: "h" })]).length, 1);
});

// ── 3. 이 훈련 했어요? ──
test("이 훈련 했어요?: 날짜 · 종류 · 시간 ±30% 안이면 후보 하나", () => {
  const lines = [{ id: "L1", date: TODAY, slot: null, updatedAt: 0, blocks: [
    { id: "warm", kind: "warmup", title: "준비", min: 5 },
    { id: "easy", kind: "run", title: "이지런", min: 40 },
    { id: "gym", kind: "strength", title: "근력", min: 15 },
  ] }];
  const w = (over) => watch({ id: "w", sec: 2400, ...over });
  assert.equal(R.matchCandidate(w({}), lines).block.id, "easy");
  assert.equal(R.matchCandidate(w({ sec: 2400 * 1.3 }), lines).block.id, "easy");
  assert.equal(R.matchCandidate(w({ sec: 2400 * 0.7 }), lines).block.id, "easy");
  assert.equal(R.matchCandidate(w({ sec: 2400 * 1.31 }), lines), null);
  assert.equal(R.matchCandidate(w({ date: "2026-12-10" }), lines), null);
  assert.equal(R.matchCandidate(w({ kind: "walk" }), lines), null);
  assert.equal(R.matchCandidate(w({ matchAsked: true }), lines), null);
  assert.equal(R.matchCandidate(w({ from: "quick", origin: "manual" }), lines), null);
  assert.equal(R.matchCandidate(w({}), lines, new Set(["easy"])), null);
  assert.equal(R.matchCandidate(w({ kind: "strength", sec: 900 }), lines).block.id, "gym");
});

test("이 훈련 했어요?: 대답하면 다시 묻지 않아요", () => {
  const store = memStore();
  const run = R.addRecord({ date: TODAY, km: 6, sec: 2400, from: "watch", origin: "watch", kind: "run" }, store, 1);
  const lines = [{ id: "L1", date: TODAY, slot: null, updatedAt: 0, blocks: [{ id: "easy", kind: "run", title: "이지런", min: 40 }] }];
  assert.ok(R.matchCandidate(R.readLog(store)[0], lines));
  R.answerMatch(run.id, null, store);
  assert.equal(R.matchCandidate(R.readLog(store)[0], lines), null);
  const other = R.addRecord({ date: TODAY, km: 6, sec: 2400, from: "watch", origin: "watch", kind: "run" }, store, 2);
  R.answerMatch(other.id, "easy", store);
  assert.equal(R.readLog(store).find((r) => r.id === other.id).blockId, "easy");
  assert.ok(R.doneBlocks(R.readLog(store)).has("easy"));
});

// ── 4. 내 기록 다시 보기 ──
const day = (n) => {
  const d = new Date(Date.UTC(2026, 11, 11) - n * 86_400_000);
  return d.toISOString().slice(0, 10);
};

test("내 기록: 가장 좋은 기록으로 10K 환산 · 편한 페이스는 가운데 값 · 주간 거리", () => {
  const runs = [
    { date: day(3), km: 10, sec: 48 * 60, kind: "run" },
    { date: day(5), km: 8, sec: 8 * 400, kind: "run" },
    { date: day(9), km: 6, sec: 6 * 420, kind: "run" },
    { date: day(12), km: 6, sec: 6 * 410, kind: "run" },
    { date: day(15), km: 4, sec: 4 * 600, kind: "walk" },
  ];
  const r = L.relevel(runs, TODAY);
  assert.deepEqual(r.race, { km: 10, sec: 48 * 60, date: day(3) });
  assert.equal(r.tenK, 48 * 60);
  assert.equal(r.easyPace, 405); // 288 · 400 · 410 · 420 의 가운데
  assert.equal(r.weeklyKm, 5);
  assert.equal(r.count, 5);
});

test("내 기록: 6주 밖은 무시(41일 전 넣고 42일 전 뺌)", () => {
  const fast = { km: 10, sec: 40 * 60, kind: "run" };
  assert.equal(L.relevel([{ date: day(41), ...fast }], TODAY).tenK, 40 * 60);
  assert.equal(L.relevel([{ date: day(42), ...fast }, { date: day(2), km: 10, sec: 58 * 60, kind: "run" }], TODAY).tenK, 58 * 60);
  assert.equal(L.relevel([{ date: day(50), ...fast }], TODAY).race, null);
});

test("내 기록: 편한 달리기가 실력으로 잡히지 않아요(가장 좋은 하나)", () => {
  const runs = [{ date: day(1), km: 5, sec: 5 * 330, kind: "run" }, ...Array.from({ length: 10 }, (_, i) => ({ date: day(i + 2), km: 8, sec: 8 * 450, kind: "run" }))];
  assert.equal(L.relevel(runs, TODAY).race.km, 5);
});

test("내 기록: 쉬지 않고 이어 달린 가장 긴 분(걷기는 빼고)", () => {
  assert.equal(L.relevel([{ date: day(1), km: 2, sec: 1200, kind: "walk" }], TODAY).nonstopMin, 0);
  assert.equal(L.relevel([{ date: day(1), km: 0, sec: 1500, kind: "run", nonstopMin: 4 }], TODAY).nonstopMin, 4);
  assert.equal(L.relevel([{ date: day(1), km: 0, sec: 900, kind: "run" }], TODAY).nonstopMin, 15);
});

const rec10 = (now, more = {}) => ({ mode: "rec", dist: "10k", distName: "10K", now, fresh: false, ...more });

test("내 기록: 적어 둔 것보다 1분 넘게 빠르면 한 번만 묻고, [지금 그대로]면 6주 동안 다시 안 물어요", () => {
  const r = L.relevel([{ date: day(3), km: 10, sec: 48 * 60 + 20, kind: "run" }], TODAY);
  const offer = L.recordOffer(r, rec10(50), null, TODAY);
  assert.deepEqual(offer, { to: 48, race: { km: 10, sec: 48 * 60 + 20, date: day(3) }, text: "10K 48분으로 바꿀까요?" });
  assert.equal(L.recordOffer(r, rec10(48), null, TODAY), null, "같은 분이면 안 물음");
  const store = memStore();
  L.saveRelevelMemory(L.markAsked(offer, TODAY, "no"), store);
  const mem = L.readRelevelMemory(store);
  assert.equal(L.recordOffer(r, rec10(50), mem, TODAY), null);
  assert.equal(L.recordOffer({ ...r }, rec10(50), mem, day(-41)), null); // 41일 뒤도 안 물음
  assert.ok(L.recordOffer(r, rec10(50), mem, day(-42))); // 6주가 지나면 다시
  assert.equal(L.recordOffer(r, rec10(50), L.markAsked(offer, TODAY, null), TODAY), null); // 닫기만 해도 한 번
  assert.ok(L.recordOffer(r, rec10(50), L.markAsked(offer, TODAY, "yes"), TODAY));
  // 그 뒤 더 빨라졌으면 6주 안이어도 다시 물음.
  const faster = L.relevel([{ date: day(1), km: 10, sec: 46 * 60, kind: "run" }], TODAY);
  assert.equal(L.recordOffer(faster, rec10(50), mem, TODAY).to, 46);
});

test("내 기록: 느린 쪽으로는 묻지 않고, 시간으로 맞추는 사람에게도 안 물어요 · 아직 안 적었으면 정할지 물어요", () => {
  const slow = L.relevel([{ date: day(3), km: 10, sec: 58 * 60, kind: "run" }], TODAY);
  assert.equal(L.recordOffer(slow, rec10(50), null, TODAY), null);
  assert.equal(L.recordOffer(slow, rec10(70, { mode: "time" }), null, TODAY), null);
  assert.equal(L.recordOffer(slow, rec10(50, { fresh: true }), null, TODAY).text, "10K 58분으로 정할까요?");
  const walks = L.relevel([{ date: day(3), km: 3, sec: 1800, kind: "walk" }], TODAY);
  assert.equal(L.recordOffer(walks, rec10(50), null, TODAY), null);
  // 5K 로 맞추는 사람은 5K 로 바꿔 물음.
  const ten = L.relevel([{ date: day(3), km: 10, sec: 50 * 60, kind: "run" }], TODAY);
  const five = L.recordOffer(ten, { mode: "rec", dist: "5k", distName: "5K", now: 30, fresh: false }, null, TODAY);
  assert.ok(five.to >= 23 && five.to <= 24 && five.race.km === 5, JSON.stringify(five));
});

// ── 5. 이어 가기 ──
test("이어 가기(⑱-2): 걷기 · 근력 · [오늘은 쉬기]도 한 주로 쳐요", () => {
  // 12/11 금 → 이번 주 12/6(일)~
  const records = [{ date: "2026-12-08", km: 0, sec: 900 }, { date: "2026-12-01", km: 3, sec: 1800 }];
  const rest = ["2026-11-25"];
  const s = R.activeStreak(records, rest, TODAY);
  assert.equal(s.weeks, 3);
  assert.equal(s.thisWeek, true);
  // 옛 streak 은 그대로(달린 km 만 — 지난주 하나)
  assert.equal(R.streak(records.map((r, i) => ({ id: String(i), ...r })), TODAY).weeks, 1);
  assert.equal(R.activeStreak([{ date: "2026-12-08", km: 0, sec: 0 }], [], TODAY).weeks, 0);
});
