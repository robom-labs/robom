// ⑱-7 기록 화면(판 Sync)의 순수 계산 시험: 폼 → 기록 · 합치기 단추 상태 · 도장 판 보이기 · 종류 칩 · 오늘 플랜 블록 · 내 수준 카드.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const S = await import("../lib/records/screen.ts");
const R = await import("../lib/records/index.ts");
const Q = await import("../lib/records/quick.ts");
const { createStored, markDone } = await import("../lib/plan-store/index.ts");

const TODAY = "2026-12-11";
const memStore = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
};
const T0 = Date.UTC(2026, 11, 11, 10, 0, 0);
const rec = (over) => ({ id: over.id, date: TODAY, km: 5, sec: 1800, at: 1, from: "timer", origin: "timer", kind: "run", startAt: T0, ...over });
const form = (over) => ({ ...S.blankForm(over.kind ?? "run"), ...over });

// ── 폼 → 기록 ──
test("폼 → 기록: 달리기 오늘 · 거리 · 느낌", () => {
  const out = S.submitForm(form({ time: "30:00", km: "5", feel: "right" }), TODAY);
  assert.equal(out.ok, true);
  assert.deepEqual({ date: out.record.date, km: out.record.km, sec: out.record.sec, kind: out.record.kind, origin: out.record.origin, feeling: out.record.feeling }, { date: TODAY, km: 5, sec: 1800, kind: "run", origin: "manual", feeling: "right" });
});

test("폼 → 기록: 어제 · [몇 바퀴]는 400m × N, 거리 칸 글자는 무시", () => {
  const out = S.submitForm(form({ day: "yesterday", time: "12:00", dist: "laps", laps: "8", km: "99" }), TODAY);
  assert.equal(out.ok, true);
  assert.equal(out.record.date, "2026-12-10");
  assert.equal(out.record.km, 3.2);
  assert.equal(out.record.laps, 8);
});

test("폼 → 기록: 걷기는 거리 없이도, 근력은 동작 · 세트", () => {
  const walk = S.submitForm(form({ kind: "walk", time: "20" }), TODAY);
  assert.equal(walk.ok, true);
  assert.equal(walk.record.km, 0);
  assert.equal(S.bigTime(walk.record.sec), "20분");
  const gym = S.submitForm(form({ kind: "strength", time: "15", moves: "6", sets: "2" }), TODAY);
  assert.equal(gym.ok, true);
  assert.deepEqual(gym.record.strength, { moves: 6, sets: 2 });
});

test("폼 → 기록: 틀린 입력은 오류 한 줄(저장 안 함)", () => {
  assert.equal(S.submitForm(form({ time: "" }), TODAY).error, R.MANUAL_ERROR.time);
  assert.equal(S.submitForm(form({ time: "30:00", km: "abc" }), TODAY).error, R.MANUAL_ERROR.km);
  assert.equal(S.submitForm(form({ time: "10:00", km: "10" }), TODAY).error, R.MANUAL_ERROR.fast);
  assert.equal(S.submitForm(form({ day: "pick", date: "2026-12-12", time: "30" }), TODAY).error, R.MANUAL_ERROR.date);
  assert.equal(S.submitForm(form({ kind: "strength", time: "15", moves: "", sets: "2" }), TODAY).error, R.MANUAL_ERROR.moves);
  const err = S.submitForm(form({ time: "30:00", dist: "laps", laps: "0" }), TODAY).error;
  assert.equal(err, R.MANUAL_ERROR.laps);
  assert.equal(err.includes("\n"), false);
});

test("[했어요] 채움 → 화면 칸 → 같은 기록(blockId 이어짐)", () => {
  const filled = { kind: "run", date: TODAY, time: "40:00", km: "6.5", blockId: "plan:2026-12-11" };
  const state = S.stateFromManual(filled, TODAY);
  assert.equal(state.day, "today");
  const out = S.submitForm(state, TODAY);
  assert.equal(out.ok, true);
  assert.equal(out.record.blockId, "plan:2026-12-11");
  assert.equal(S.stateFromManual({ ...filled, date: "2026-12-01" }, TODAY).day, "pick");
});

// ── 합치기 단추 ──
test("합치기 단추: 안 묶임 → 없음 · 3% 안 → [따로 두기]만 · 넘으면 [워치 거리로] · 고른 뒤 on", () => {
  assert.deepEqual(S.mergeButtons({ merged: false, distanceChoice: null }), { watch: "hidden", apart: false, timerKm: null, watchKm: null, gapPct: null });
  const timer = rec({ id: "t", km: 4.85, elapsedSec: 1800 });
  const near = rec({ id: "w", origin: "watch", from: "watch", km: 4.95, startAt: T0 + 60_000 });
  const [close] = R.mergeLog([timer, near]);
  assert.equal(close.merged, true);
  assert.deepEqual(S.mergeButtons(close), { watch: "hidden", apart: true, timerKm: null, watchKm: null, gapPct: null });
  const far = rec({ id: "w2", origin: "watch", from: "watch", km: 5.03, startAt: T0 + 60_000 });
  const [offer] = R.mergeLog([timer, far]);
  const b = S.mergeButtons(offer);
  assert.equal(b.watch, "offer");
  assert.equal(b.gapPct, 3.7);
  const [on] = R.mergeLog([{ ...timer, kmFrom: "watch" }, far]);
  assert.equal(S.mergeButtons(on).watch, "on");
  assert.equal(on.run.km, 5.03);
  assert.equal(S.sourceOf(on), "merged");
});

test("합치기 단추가 진짜로: [워치 거리로] · [따로 두기] 뒤 카드 둘", () => {
  const store = memStore();
  const timer = R.addRecord({ date: TODAY, km: 4.85, sec: 1800, from: "timer", origin: "timer", kind: "run", startAt: T0 }, store, 1);
  R.addRecord({ date: TODAY, km: 5.03, sec: 1841, from: "watch", origin: "watch", kind: "run", startAt: T0 + 60_000 }, store, 2);
  assert.equal(R.mergeLog(R.readLog(store)).length, 1);
  assert.equal(R.chooseWatchDistance(timer.id, true, store), true);
  assert.equal(S.mergeButtons(R.mergeLog(R.readLog(store))[0]).watch, "on");
  const [card] = R.mergeLog(R.readLog(store));
  assert.equal(R.keepApart(card.timer.id, card.watch.id, store), true);
  const after = R.mergeLog(R.readLog(store));
  assert.equal(after.length, 2);
  assert.ok(after.every((item) => S.mergeButtons(item).apart === false));
});

// ── 도장 판 ──
test("도장 판: 기록 5개 전에만", () => {
  assert.equal(S.showStampBoard(0), true);
  assert.equal(S.showStampBoard(4), true);
  assert.equal(S.showStampBoard(5), false);
  assert.equal(S.ANALYSIS_MIN, 5);
});

test("도장 사다리: 걷기 · 걷뛰 · 이어 달린 분 · 3km · 5K", () => {
  const none = S.stampLadder([]);
  assert.equal(none.length, 8);
  assert.ok(none.every((stamp) => !stamp.got));
  const got = S.stampLadder([
    { kind: "walk", sec: 1200, km: 0 },
    { kind: "run", sec: 1500, km: 3.2, nonstopMin: 22 },
  ]);
  const has = Object.fromEntries(got.map((stamp) => [stamp.key, stamp.got]));
  assert.deepEqual(has, { walk: true, walkrun: true, run5: true, run10: true, run20: true, run30: false, "3k": true, "5k": false });
});

// ── 칩 · 달력 ──
test("종류 칩: 걷뛰는 이어 달린 분이 90% 아래인 달리기, 칩은 있는 종류만", () => {
  assert.equal(S.chipOf({ kind: "run", sec: 1800, nonstopMin: 10 }), "walkrun");
  assert.equal(S.chipOf({ kind: "run", sec: 1800, nonstopMin: 30 }), "run");
  assert.equal(S.chipOf({ sec: 1800 }), "run");
  assert.equal(S.chipOf({ kind: "walk", sec: 600 }), "walk");
  const chips = S.chipsFor([{ kind: "walk", sec: 600 }, { kind: "walk", sec: 900 }, { kind: "run", sec: 1800 }]);
  assert.deepEqual(chips.map((chip) => [chip.key, chip.count]), [["all", 3], ["walk", 2], ["run", 1]]);
  const cards = R.mergeLog([rec({ id: "a", kind: "walk", km: 0, startAt: undefined }), rec({ id: "b", startAt: undefined })]);
  assert.deepEqual(S.filterCards(cards, "walk").map((card) => card.run.id), ["a"]);
});

test("달력: 걷기만 한 날도 색칠, 일요일부터", () => {
  const cells = S.monthCells([{ date: "2026-12-03", kind: "walk", sec: 1200, km: 0 }, { date: "2026-12-05", kind: "strength", sec: 900, km: 0 }, { date: "2026-12-05", kind: "run", sec: 1800, km: 5 }], "2026-12");
  assert.equal(cells.filter((cell) => cell === null).length, 2, "12월 1일은 화요일");
  assert.equal(cells.find((cell) => cell?.date === "2026-12-03").chip, "walk");
  assert.equal(cells.find((cell) => cell?.date === "2026-12-05").chip, "run");
  assert.equal(cells.find((cell) => cell?.date === "2026-12-04").chip, null);
  assert.equal(cells.filter(Boolean).length, 31);
  assert.deepEqual(S.monthSummary([{ date: "2026-12-03", sec: 1200, km: 0 }, { date: "2026-12-05", sec: 1800, km: 5 }], "2026-12"), { days: 2, sec: 3000, km: 5 });
  assert.equal(S.activeWeeks([{ date: "2026-12-10", sec: 600, km: 0 }, { date: "2026-12-02", sec: 600, km: 0 }], TODAY), 2);
});

test("큰 글씨 시간 · 페이스", () => {
  assert.equal(S.bigTime(1200), "20분");
  assert.equal(S.bigTime(3900), "1시간 5분");
  assert.equal(S.bigTime(7200), "2시간");
  assert.equal(S.paceText({ km: 5, sec: 1800 }), "6:00");
  assert.equal(S.paceText({ km: 0, sec: 1800 }), null);
});

// ── 불러오기 ──
test("파일 한 줄: 시작 시각 · 지문이 붙고, 같은 지문은 이미 있어요", () => {
  const run = { source: "gpx", creator: null, startIso: "2026-12-11T10:00:00.000Z", date: TODAY, km: 5.03, sec: 1841, elapsedSec: 1860, paceSec: 366, splits: [], hrAvg: 158, hrMax: 170, cadence: 176, elevGainM: 12, line: [] };
  const line = S.importedRecord(run, "a".repeat(64));
  assert.equal(line.startAt, T0);
  assert.equal(line.origin, "file");
  assert.equal(R.originOf(line), "file");
  assert.equal(S.hasHash([line], "a".repeat(64)), true);
  assert.equal(S.hasHash([line], "b".repeat(64)), false);
  // 타이머와 겹치면 카드 하나(⌚)
  const cards = R.mergeLog([rec({ id: "t", km: 4.85, elapsedSec: 1800 }), { ...line, id: "f", at: 2 }]);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].run.hrAvg, 158);
});

// ── 오늘 플랜 블록 · 이 훈련 했어요? ──
const plan = () => {
  const made = createStored({ km: 10, goal: "finish", goalSec: null, level: 1, mode: "period", weeks: 8, weekdays: [0, 1, 2, 3, 4, 5, 6], today: "2026-12-06" }, 1);
  assert.equal(made.ok, true, made.error);
  return made.stored;
};
const sessionDate = (stored) => stored.plan.weeks.flatMap((week) => week.sessions).find((item) => item.date <= TODAY && item.date >= "2026-12-06")?.date;

test("오늘 플랜 블록: 그날 훈련 → 달리기 블록, 했어요면 없음", () => {
  const stored = plan();
  const date = sessionDate(stored);
  assert.ok(date, "이번 주 훈련 있음");
  const block = S.planBlockOn(stored, date);
  assert.equal(block.kind, "run");
  assert.equal(block.id, S.planBlockId(date));
  assert.equal(S.planDateOf(block.id), date);
  const filled = R.formFromBlock(block, date, stored.plan.paces);
  assert.equal(filled.blockId, block.id);
  assert.ok(Number(filled.km) > 0);
  assert.equal(S.planBlockOn(markDone(stored, date, "r1"), date), null);
  assert.equal(S.planBlockOn(null, date), null);
  assert.equal(S.blockLogged([{ blockId: block.id }], block.id), true);
});

test("이 훈련 했어요?: 워치 기록이 그날 블록과 비슷하면 한 번, 손 기록 · 물은 기록은 안 물음", () => {
  const stored = plan();
  const date = sessionDate(stored);
  const block = S.planBlockOn(stored, date);
  const lines = S.planLines(stored, TODAY);
  assert.ok(lines.some((line) => line.date === date));
  const watch = rec({ id: "w", date, origin: "watch", from: "watch", sec: block.min * 60 });
  const q = S.matchQuestion([watch], lines);
  assert.equal(q.run.id, "w");
  assert.equal(q.candidate.block.id, block.id);
  assert.equal(S.matchQuestion([{ ...watch, origin: "manual", from: "quick" }], lines), null);
  assert.equal(S.matchQuestion([{ ...watch, matchAsked: true }], lines), null);
  assert.equal(S.matchQuestion([{ ...watch, sec: block.min * 60 * 2 }], lines), null);
});

// ── 내 수준 ──
test("내 수준 카드: 지금 수준 = 고른 것 > 플랜, 다를 때만 묻고 거절은 기억", () => {
  const stored = plan();
  assert.equal(S.currentLevel(null, stored), stored.plan.level + 3);
  assert.equal(S.currentLevel(6, stored), 6);
  assert.equal(S.currentLevel(null, null), null);
  const runs = [rec({ id: "a", date: "2026-12-01", km: 10, sec: 2700 }), rec({ id: "b", date: "2026-12-05", km: 6, sec: 2160 })];
  const card = S.levelCard(runs, TODAY, 3, null);
  assert.equal(card.result.weeklyKm > 0, true);
  assert.ok(card.offer && card.offer.up, "입문보다 빠른 10K 45분 → 올릴까요?");
  assert.match(card.offer.text, /올릴까요\?$/);
  const same = S.levelCard(runs, TODAY, card.offer.to, null);
  assert.equal(same.offer, null, "같으면 안 물음");
  const no = { askedAt: TODAY, to: card.offer.to, answer: "no" };
  assert.equal(S.levelCard(runs, TODAY, 3, no).offer, null, "거절은 6주 기억");
  const unknown = S.levelCard(runs, TODAY, null, null);
  assert.match(unknown.offer.text, /정할까요\?$/);
  assert.equal(S.levelCard(runs, TODAY, null, no).offer, null);
});

test("내 수준 저장: 내 값(me-values) fitLevel 칸, 다른 칸은 그대로 · 틀린 수준은 버림", async () => {
  const M = await import("../lib/me-values/index.ts");
  const me = { race: { km: 10, sec: 3000 }, age: 40 };
  const next = S.withFitLevel(me, 5);
  assert.deepEqual(M.cleanMe(next), { race: { km: 10, sec: 3000 }, age: 40, fitLevel: 5 });
  assert.equal(M.cleanMe({ fitLevel: 9 }).fitLevel, undefined);
  assert.equal(M.cleanMe({ fitLevel: 2.5 }).fitLevel, undefined);
  assert.equal(M.parseMe(JSON.stringify(S.withFitLevel({}, 0))).fitLevel, 0);
  assert.equal(S.currentLevel(M.parseMe(JSON.stringify(next)).fitLevel ?? null, null), 5);
});

test("지우기: 카드 하나 = 기기 기록 id(묶이면 둘) → 진짜로 빠지고, 되돌리기로 돌아옴", () => {
  const store = memStore();
  const timer = R.addRecord({ date: TODAY, km: 4.85, sec: 1800, from: "timer", origin: "timer", kind: "run", startAt: T0 }, store, 1);
  const watch = R.addRecord({ date: TODAY, km: 5.03, sec: 1841, from: "watch", origin: "watch", kind: "run", startAt: T0 + 60_000 }, store, 2);
  R.addRecord({ date: "2026-12-01", km: 0, sec: 1200, from: "quick", origin: "manual", kind: "walk" }, store, 3);
  const [merged, walk] = R.mergeLog(R.readLog(store));
  assert.deepEqual(S.cardRecordIds(merged).sort(), [timer.id, watch.id].sort());
  assert.deepEqual(S.cardRecordIds(walk), [walk.run.id]);
  const gone = R.readLog(store).filter((run) => S.cardRecordIds(merged).includes(run.id));
  for (const id of S.cardRecordIds(merged)) assert.equal(R.removeRun(id, store), true);
  assert.equal(R.readLog(store).length, 1);
  assert.deepEqual(Q.putRecords(gone, store).sort(), [timer.id, watch.id].sort());
  assert.equal(R.mergeLog(R.readLog(store)).length, 2);
});

test("파일 길 선은 80점까지 솎아 기기에만(처음 · 끝 남김)", () => {
  const line = Array.from({ length: 200 }, (_, i) => [37.5 + i * 0.0001, 127]);
  const thin = S.thinLine(line);
  assert.equal(thin.length, 80);
  assert.deepEqual(thin[0], line[0]);
  assert.deepEqual(thin[79], line[199]);
  assert.equal(S.thinLine(line.slice(0, 5)).length, 5);
  const run = { source: "gpx", creator: null, startIso: "2026-12-11T10:00:00.000Z", date: TODAY, km: 5, sec: 1800, elapsedSec: 1800, paceSec: 360, splits: [], hrAvg: null, hrMax: null, cadence: null, elevGainM: null, line };
  assert.equal(S.importedRecord(run, "c".repeat(64)).line.length, 80);
  assert.equal(S.importedRecord({ ...run, line: [] }, "c".repeat(64)).line, undefined);
});
