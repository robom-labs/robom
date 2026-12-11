// 훈련 화면 잇기(lib/train-connect) 시험 — MASTER_PLAN_V2 3-6: 카드 거르기 · 내 페이스 · 플랜에 넣기 · 오늘 식판 · 기록 → 내 값.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const C = await import("../lib/train-connect/index.ts");
const S = await import("../lib/plan-store/index.ts");
const W = await import("../data/train-v2/run-workouts.ts");
const E = await import("../lib/plan-engine/index.ts");
const D = await import("../lib/dates.ts");

const START = "2026-12-13";
const plan = (extra = {}) => {
  const made = S.createStored({ km: 10, goal: "record", goalSec: 52 * 60, level: 3, mode: "period", weeks: 10, weekdays: [1, 3, 5, 6], today: START, ...extra }, 1);
  assert.ok(made.ok, made.error);
  return made.stored;
};

test("내 페이스: 내 값의 최근 기록이 먼저 · 없으면 수준의 기준", () => {
  const mine = C.myPaces({ race: { km: 10, sec: 50 * 60 } });
  assert.deepEqual([mine.from, mine.level], ["mine", E.levelFromRecord(10, 3000)]);
  assert.deepEqual(mine.paces, E.paceSetFromRace(10, 3000));
  const picked = C.myPaces({}, 4);
  assert.deepEqual([picked.from, picked.level], ["level", 4]);
  assert.deepEqual(picked.paces, E.paceSetFor10k(E.LEVELS[4].basis10k));
  assert.deepEqual([C.myPaces({}).from, C.myPaces({}).level], ["level", 1], "아무것도 없으면 초급 기준");
  assert.equal(C.myPaces({ race: { km: 5, sec: 1500 } }, 0).from, "mine", "기록이 있으면 고른 수준보다 기록");
});

test("훈련 카드 90개: 분 · km · 본훈련 페이스 · 거르기 · 내 수준 먼저", () => {
  const mine = C.myPaces({ race: { km: 10, sec: 55 * 60 } });
  const all = C.workoutCards({}, mine);
  assert.equal(all.length, W.RUN_WORKOUTS.length);
  for (const card of all) {
    const total = E.totals(card.workout.steps, E.paceOf(mine.paces));
    assert.equal(card.min, Math.round(total.sec / 60), card.workout.id);
    assert.equal(card.km, Math.round(total.m / 100) / 10, card.workout.id);
    assert.ok(card.min >= 10 && card.min <= 300 && card.km > 0.5, `${card.workout.id}: ${card.min}분 ${card.km}km`);
    assert.ok([1, 2, 3].includes(card.effort));
    assert.ok(card.mainPace >= 150 && card.mainPace <= 900, `${card.workout.id}: 본훈련 페이스 ${card.mainPace}`);
    assert.equal(card.gap, card.workout.level - mine.level);
  }
  assert.deepEqual(all.map((card) => Math.abs(card.gap)), [...all.map((card) => Math.abs(card.gap))].sort((a, b) => a - b), "내 수준에 가까운 것부터");
  const same = all.filter((card) => card.gap === 0);
  assert.deepEqual(same.map((card) => card.min), [...same.map((card) => card.min)].sort((a, b) => a - b), "같은 수준 안에서는 짧은 것부터");
  // 빠른 사람은 같은 훈련(거리로 적힌 구간)이 더 짧게 걸려요
  const fast = C.myPaces({ race: { km: 10, sec: 38 * 60 } });
  const byMeters = W.RUN_WORKOUTS.find((workout) => workout.steps.some((step) => step.m));
  assert.ok(C.workoutCard(byMeters, fast).mainPace < C.workoutCard(byMeters, mine).mainPace);

  const tempo = C.workoutCards({ kind: "tempo" }, mine);
  assert.ok(tempo.length >= 12 && tempo.every((card) => card.workout.kind === "tempo"));
  const near = C.workoutCards({ level: "mine" }, mine);
  assert.ok(near.length > 0 && near.every((card) => Math.abs(card.gap) <= 1));
  assert.ok(C.workoutCards({ level: 0 }, mine).every((card) => card.workout.level === 0));
  const short = C.workoutCards({ maxMin: 30 }, mine);
  assert.ok(short.length > 0 && short.length < all.length && short.every((card) => card.min <= 30));
  const track = C.workoutCards({ place: "track" }, mine);
  assert.ok(track.length > 0 && track.every((card) => card.workout.place === "track" || card.workout.place === "any"));
  const both = C.workoutCards({ kind: "interval", level: "mine", maxMin: 60 }, mine);
  assert.ok(both.every((card) => card.workout.kind === "interval" && Math.abs(card.gap) <= 1 && card.min <= 60));
  assert.deepEqual(C.workoutCards({ kind: "interval", maxMin: 5 }, mine), []);
  const counts = C.kindCounts({ level: "mine" }, mine);
  assert.deepEqual(Object.keys(counts), ["easy", "tempo", "interval", "lsd", "recovery", "race"]);
  assert.equal(Object.values(counts).reduce((sum, n) => sum + n, 0), near.length);
  for (const kind of Object.keys(counts)) assert.equal(counts[kind], C.workoutCards({ level: "mine", kind }, mine).length, kind);
});

test("플랜에 넣기: 빈 날 · 바꿔 넣기 · 대회 날 · 지난 날 · 강한 날 이틀 금지", () => {
  const stored = plan();
  const week = stored.plan.weeks[3];
  const today = week.sunday;
  const days = [0, 1, 2, 3, 4, 5, 6].map((n) => D.addDaysIso(week.sunday, n));
  const at = (item, date) => S.sessionOn(item.plan, date);
  const easy = W.RUN_WORKOUTS.find((workout) => workout.kind === "easy" && workout.level === 3);
  const hard = W.RUN_WORKOUTS.find((workout) => workout.kind === "interval" && workout.level === 3);
  const long = W.RUN_WORKOUTS.find((workout) => workout.kind === "lsd" && workout.level === 3);

  const made = C.sessionFrom(hard, days[2], week.paces);
  assert.deepEqual([made.kind, made.workout, made.hard, made.title, made.day, made.date], ["quality", "interval", true, hard.name, 2, days[2]]);
  const total = E.totals(hard.steps, E.paceOf(week.paces));
  assert.deepEqual([made.min, made.km], [Math.round(total.sec / 60), Math.round(total.m / 100) / 10]);
  assert.deepEqual(made.steps, hard.steps);
  assert.notEqual(made.steps[0], hard.steps[0], "자료를 그대로 물고 있지 않아요(복사)");
  assert.deepEqual([C.sessionFrom(long, days[0], week.paces).kind, C.sessionFrom(easy, days[0], week.paces).hard], ["long", false]);

  const empty = days.find((date) => !at(stored, date));
  const put = C.putWorkout(stored, easy, empty, today);
  assert.ok(put.ok);
  assert.equal(put.replaced, null);
  assert.equal(at(put.stored, empty).title, easy.name);
  assert.equal(put.stored.plan.weeks[3].sessions.length, week.sessions.length + 1);
  assert.equal(put.stored.plan.weeks[3].km, Math.round(put.stored.plan.weeks[3].sessions.reduce((sum, item) => sum + item.km, 0) * 10) / 10);
  assert.deepEqual(put.stored.plan.weeks[3].sessions.map((item) => item.date), [...put.stored.plan.weeks[3].sessions.map((item) => item.date)].sort());
  assert.equal(put.stored.changes.at(-1).text, `훈련(${easy.name})을 넣었어요.`);
  assert.equal(at(stored, empty), null, "원래 플랜은 그대로(새 것을 돌려줘요)");

  const busy = week.sessions.find((item) => item.kind !== "race");
  const swap = C.putWorkout(stored, easy, busy.date, today);
  assert.equal(swap.replaced, busy.title);
  assert.equal(at(swap.stored, busy.date).title, easy.name);
  assert.equal(swap.stored.plan.weeks[3].sessions.length, week.sessions.length);

  assert.equal(C.putWorkout(stored, easy, D.addDaysIso(today, -1), today).error, "지난 날에는 넣을 수 없어요.");
  assert.equal(C.putWorkout(stored, easy, D.addDaysIso(stored.plan.end, 20), today).error, "플랜 안의 날에만 넣을 수 있어요.");
  const racePlan = plan({ mode: "race", raceDate: "2027-03-07", weeks: undefined });
  assert.equal(C.putWorkout(racePlan, easy, "2027-03-07", "2027-03-01").error, "대회 날에는 넣을 수 없어요.");
  assert.equal(C.putWorkout(racePlan, hard, "2027-03-06", "2027-03-01").error, "다음 날이 강한 훈련이에요. 다른 날을 골라 주세요.");
  const quality = stored.plan.weeks.flatMap((item) => item.sessions).find((item) => item.kind === "quality" && item.date > today);
  assert.equal(C.putWorkout(stored, hard, D.addDaysIso(quality.date, 1), today).error, "앞 날이 강한 훈련이에요. 다른 날을 골라 주세요.");
  assert.ok(C.putWorkout(stored, easy, D.addDaysIso(quality.date, 1), today).ok, "쉬운 훈련은 강한 날 옆에도 돼요");
});

test("오늘 식판: 플랜의 오늘 훈련으로 자동", () => {
  assert.equal(C.trayToday(null, START), "rest");
  const stored = plan({ mode: "race", raceDate: "2027-03-07", weeks: undefined });
  const sessions = stored.plan.weeks.flatMap((week) => week.sessions);
  const far = (item) => item.date < "2027-02-20";
  const long = sessions.find((item) => item.kind === "long" && far(item));
  const easy = sessions.find((item) => item.kind === "easy" && far(item));
  const quality = sessions.find((item) => item.kind === "quality" && far(item));
  assert.equal(C.trayToday(stored, long.date), "long");
  assert.equal(C.trayToday(stored, easy.date), "normal");
  assert.equal(C.trayToday(stored, quality.date), "normal");
  assert.equal(C.trayToday(stored, "2027-03-07"), "race");
  for (const date of ["2027-03-04", "2027-03-05", "2027-03-06"]) assert.equal(C.trayToday(stored, date), "carbload", date);
  assert.notEqual(C.trayToday(stored, "2027-03-03"), "carbload", "대회 4일 전은 아직");
  const restDay = [1, 2, 3].map((n) => D.addDaysIso(long.date, n)).find((date) => !S.sessionOn(stored.plan, date) && D.addDaysIso(date, -1) === long.date);
  if (restDay) {
    assert.equal(C.trayToday(stored, restDay), "rest", "어제 긴 달리기를 안 했으면 그냥 쉬는 날");
    assert.equal(C.trayToday(S.markDone(stored, long.date), restDay), "recovery", "어제 긴 달리기를 했으면 회복");
  }
  const empty = [1, 2, 3, 4].map((n) => D.addDaysIso(easy.date, n)).find((date) => !S.sessionOn(stored.plan, date) && S.sessionOn(stored.plan, D.addDaysIso(date, -1))?.kind !== "long");
  assert.equal(C.trayToday(stored, empty, true), "rest", "근력만 하는 날 = 밥 1/4");
  assert.equal(C.trayToday(stored, "2027-06-01"), "rest", "플랜이 끝난 뒤");
});

test("기록 → 내 값: 90일 안 · 3km 넘는 것 가운데 환산 실력이 가장 좋은 하나", () => {
  const today = "2026-12-11";
  const runs = [
    { date: "2026-12-01", km: 8, sec: 8 * 370 }, // 편한 달리기
    { date: "2026-11-20", km: 10, sec: 50 * 60 }, // 10K 50:00
    { date: "2026-11-25", km: 5, sec: 24 * 60 + 30 }, // 5K 24:30 → 10K 로 약 51:05
    { date: "2026-08-01", km: 10, sec: 45 * 60 }, // 90일 밖
    { date: "2026-12-05", km: 1, sec: 220 }, // 너무 짧음
    { date: "2026-12-06", km: 10, sec: 10 * 100 }, // 말이 안 되는 페이스
    { date: "2026-12-20", km: 10, sec: 40 * 60 }, // 앞날
  ];
  assert.deepEqual(C.raceFromRuns(runs, today), { km: 10, sec: 3000, date: "2026-11-20" });
  assert.deepEqual(C.raceFromRuns(runs.filter((run) => run.date !== "2026-11-20"), today), { km: 5, sec: 1470, date: "2026-11-25" });
  assert.equal(C.raceFromRuns([], today), null);
  assert.equal(C.raceFromRuns(runs.slice(3), today), null);
  const picked = C.raceFromRuns(runs, today);
  assert.equal(C.myPaces({ race: picked }).from, "mine", "고른 기록이 바로 내 페이스가 돼요");
});
