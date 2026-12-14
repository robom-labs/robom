// 훈련 만들기(lib/fit) 시험 — ⑱-1 · ⑱-2 · ⑱-8 · ⑱-13 · ⑱-16.
// 합격선(⑱-13): 수준 9 × 그 수준 종류 × 15~120분(5분) · 걷기 6 × 빠르기 3 × 15~120분 → 빈칸 0.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const F = await import("../lib/fit/index.ts");
const B = await import("../lib/blocks/types.ts");
const S = await import("../lib/plan-engine/steps.ts");
const P = await import("../lib/plan-engine/paces.ts");
const L = await import("../lib/plan-engine/levels.ts");
const D = await import("../data/train-v2/programs.ts");

const TIMES = Array.from({ length: 22 }, (_, i) => 15 + i * 5); // 15 … 120
const tolerance = (min) => Math.max(1, min * 0.05);

/** 한 훈련이 합격인지: 빈칸 0 · 합계 ± · 준비/마무리 ≥ 3 · 힘든 몫 ≤ 상한 · NaN/0 없음. 틀리면 이유. */
function problem(workout, paces, cap) {
  if (!workout || !Array.isArray(workout.steps) || workout.steps.length < 3) return "빈칸";
  for (const step of workout.steps) {
    const why = S.stepProblem(step);
    if (why) return why;
  }
  const flat = S.flatten(workout.steps, F.workoutPaceOf(workout, paces));
  if (flat.some((item) => !(item.sec > 0) || !Number.isFinite(item.sec) || !Number.isFinite(item.m))) return "NaN/0 구간";
  const stats = F.fitStats(workout, paces);
  if (Math.abs(stats.sec / 60 - workout.min) > tolerance(workout.min)) return `합계 ${(stats.sec / 60).toFixed(2)}분 ≠ ${workout.min}`;
  const first = workout.steps[0];
  const last = workout.steps[workout.steps.length - 1];
  if (!((first.min ?? 0) >= 3) || !((last.min ?? 0) >= 3)) return `준비 ${first.min} · 마무리 ${last.min}`;
  if (stats.hardShare > cap + 1e-9) return `힘든 몫 ${(stats.hardShare * 100).toFixed(1)}% > ${cap * 100}%`;
  return null;
}

test("준비 · 마무리는 전체에 비례(20분 5+3 · 60분 12+8 · 가장 짧아도 3분)", () => {
  assert.deepEqual(F.warmCool(20), { warm: 5, cool: 3 });
  assert.deepEqual(F.warmCool(60), { warm: 12, cool: 8 });
  for (const min of [10, 15, 25, 45, 90, 120, 240]) {
    const { warm, cool } = F.warmCool(min);
    assert.ok(warm >= 3 && cool >= 3, `${min}분`);
    assert.ok(warm + cool <= min * 0.6, `${min}분: 본운동이 남아야`);
  }
});

test("수준이 정하는 것: 힘든 몫 상한 입문 20% … 선수급 45%", () => {
  assert.equal(F.HARD_CAP[3], 0.2);
  assert.equal(F.HARD_CAP[8], 0.45);
  for (let level = 4; level <= 8; level += 1) assert.ok(F.HARD_CAP[level] > F.HARD_CAP[level - 1]);
});

test("반복 하나의 길이 · 쉬는 법: 입문 1분 빠르게 + 2분 걷기, 선수급 1km + 조깅", () => {
  const intro = F.fitToTime({ mode: "run", kind: "interval", level: 3, min: 30 });
  const set = intro.steps.find((step) => (step.reps ?? 1) > 1);
  assert.equal(set.min, 1);
  assert.deepEqual([set.rest.kind, set.rest.min], ["walk", 2]);
  const elite = F.fitToTime({ mode: "run", kind: "interval", level: 8, min: 30 });
  const eliteSet = elite.steps.find((step) => (step.reps ?? 1) > 1);
  assert.equal(eliteSet.m, 1000);
  assert.equal(eliteSet.rest.kind, "jog");
});

test("예시: 인터벌 고급 20분 ≈ 400m × 4, 40분 ≈ 3~4km", () => {
  const paces = F.levelPaces(6);
  const w20 = F.fitToTime({ mode: "run", kind: "interval", level: 6, min: 20 });
  const set20 = w20.steps.find((step) => (step.reps ?? 1) > 1);
  assert.equal(set20.m, 400);
  assert.ok(set20.reps >= 3 && set20.reps <= 5, `400m × ${set20.reps}`);
  const w40 = F.fitToTime({ mode: "run", kind: "interval", level: 6, min: 40 });
  const set40 = w40.steps.find((step) => (step.reps ?? 1) > 1);
  const km = (set40.m * set40.reps) / 1000;
  assert.ok(km >= 3 && km <= 4, `${set40.m}m × ${set40.reps} = ${km}km`);
  assert.equal(problem(w20, paces, F.HARD_CAP[6]), null);
  assert.equal(problem(w40, paces, F.HARD_CAP[6]), null);
});

test("같은 인터벌 30분 · 수준만 바꾸면 반복 길이가 길어짐", () => {
  const meters = [4, 5, 6, 7, 8].map((level) => {
    const set = F.fitToTime({ mode: "run", kind: "interval", level, min: 30 }).steps.find((step) => step.m != null && step.effort === 3);
    return set.m;
  });
  for (let i = 1; i < meters.length; i += 1) assert.ok(meters[i] >= meters[i - 1], meters.join(","));
});

test("같은 중급 인터벌 · 시간만 바꾸면 반복 수 · 길이가 늘어남", () => {
  const volume = [20, 40, 60].map((min) => {
    const set = F.fitToTime({ mode: "run", kind: "interval", level: 5, min }).steps.find((step) => step.effort === 3);
    return (set.m ?? 0) * (set.reps ?? 1);
  });
  assert.ok(volume[0] < volume[1] && volume[1] < volume[2], volume.join(","));
});

test("종류별 시간 범위 · 가장 가까운 시간(LSD 60분부터 · 입문 40분부터 · 회복 40분까지)", () => {
  assert.deepEqual(F.timeRange("run", "lsd", 5), [60, 240]);
  assert.deepEqual(F.timeRange("run", "lsd", 3), [40, 240]);
  assert.deepEqual(F.timeRange("run", "recovery", 5), [15, 40]);
  assert.equal(F.nearestTime("run", "lsd", 30, 5), 60);
  assert.equal(F.nearestTime("run", "lsd", 30, 3), 40);
  assert.equal(F.nearestTime("run", "recovery", 60, 5), 40);
  assert.equal(F.nearestTime("run", "easy", 33, 5), 35);
  assert.equal(F.nearestTime("walk", "long", 30), 60);
  assert.ok(F.inRange("run", "lsd", 60, 5) && !F.inRange("run", "lsd", 50, 5));
});

test("첫걸음 0~2 단계는 ⑱-2 표의 종류만", () => {
  const names = (level) => F.fitKinds(level).map((choice) => `${choice.mode}:${choice.kind}`);
  assert.deepEqual(names(0), ["walk:easy", "walk:brisk", "walk:loosen"]);
  assert.deepEqual(names(1), ["run:walkrun", "walk:easy", "walk:loosen"]);
  assert.deepEqual(names(2), ["run:easy", "run:walkrun", "run:walkrunLong", "walk:loosen"]);
  for (let level = 3; level <= 8; level += 1) assert.deepEqual(names(level), ["run:easy", "run:tempo", "run:interval", "run:lsd", "run:recovery", "run:race"]);
});

test("걷뛰 비율 칩 6개(30초:2분 · 1:2 · 1:1 · 2:1 · 3:1 · 5:1)가 구간으로", () => {
  assert.deepEqual(F.WALKRUN_RATIOS.map((ratio) => ratio.id), ["30s:2", "1:2", "1:1", "2:1", "3:1", "5:1"]);
  for (const ratio of F.WALKRUN_RATIOS) {
    const workout = F.fitToTime({ mode: "run", kind: "walkrun", level: 1, min: 30, ratio: ratio.id });
    const set = workout.steps.find((step) => (step.reps ?? 1) > 1);
    assert.equal(set.min, ratio.run, ratio.id);
    assert.deepEqual([set.rest.kind, set.rest.min], ["walk", ratio.walk]);
    assert.equal(F.ratioOf(workout.steps), ratio.id);
    assert.equal(problem(workout, F.levelPaces(1), F.HARD_CAP[1]), null);
  }
  assert.equal(F.defaultRatio(1, "walkrun"), "1:2");
});

test("걷기 박자 기본값: 편하게 110 · 빠르게 120 · 아주 빠르게 135", () => {
  assert.equal(F.walkCadence("easy"), 110);
  assert.equal(F.walkCadence("brisk"), 120);
  assert.equal(F.walkCadence("fast"), 135);
});

test("합격(⑱-13): 수준 9 × 그 수준 종류 × 15~120분 — 빈칸 0", () => {
  let count = 0;
  const bad = [];
  for (const level of B.FIT_LEVELS) {
    const paces = F.levelPaces(level);
    for (const choice of F.fitKinds(level)) {
      for (const min of TIMES) {
        const workout = F.fitToTime({ ...choice, level, min });
        const cap = choice.mode === "walk" ? F.WALK_HARD_CAP : F.HARD_CAP[level];
        const why = problem(workout, paces, cap);
        if (why) bad.push(`${level} ${choice.mode}:${choice.kind} ${min}분 — ${why}`);
        count += 1;
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
  assert.equal(count, 46 * 22);
});

test("합격(⑱-13): 걷기 6 × 빠르기 3 × 15~120분 — 빈칸 0", () => {
  let count = 0;
  const bad = [];
  for (const kind of B.WALK_KINDS) {
    for (const speed of ["easy", "brisk", "fast"]) {
      for (const min of TIMES) {
        const workout = F.fitToTime({ mode: "walk", kind, speed, min });
        const why = problem(workout, null, F.WALK_HARD_CAP);
        if (why) bad.push(`${kind} ${speed} ${min}분 — ${why}`);
        assert.equal(workout.mode, "walk");
        count += 1;
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
  assert.equal(count, 6 * 3 * 22);
});

test("내 기록 페이스가 있으면 그것으로(아주 빠른 · 아주 느린 기록도 빈칸 0)", () => {
  const bad = [];
  for (const [level, tenK] of [[8, 30 * 60], [6, 41 * 60], [3, 85 * 60], [5, 70 * 60]]) {
    const paces = F.fitPaces(level, { race: { km: 10, sec: tenK } });
    assert.equal(Math.round(paces.vdot), Math.round(P.paceSetFor10k(tenK).vdot));
    for (const choice of F.fitKinds(level)) {
      for (const min of TIMES) {
        const why = problem(F.fitToTime({ ...choice, level, min, paces }), paces, F.HARD_CAP[level]);
        if (why) bad.push(`${level} ${tenK / 60}분 ${choice.kind} ${min} — ${why}`);
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
  assert.equal(F.fitPaces(5, {}).vdot, F.levelPaces(5).vdot);
});

test("모든 걷뛰 비율 × 수준 0~8 × 걷뛰 · 길게 걷뛰 × 15~120분도 빈칸 0", () => {
  const bad = [];
  for (const level of B.FIT_LEVELS) {
    for (const kind of ["walkrun", "walkrunLong"]) {
      for (const ratio of F.WALKRUN_RATIOS) {
        for (const min of TIMES) {
          const why = problem(F.fitToTime({ mode: "run", kind, level, min, ratio: ratio.id }), F.levelPaces(level), F.HARD_CAP[level]);
          if (why) bad.push(`${level} ${kind} ${ratio.id} ${min} — ${why}`);
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
});

test("힘든 몫 한 단계 낮추기(ease)도 상한 안", () => {
  for (const level of [3, 5, 8]) {
    for (const kind of ["tempo", "interval", "race"]) {
      for (const min of [15, 30, 60]) {
        const base = F.fitStats(F.fitToTime({ mode: "run", kind, level, min }), F.levelPaces(level)).hardShare;
        const eased = F.fitStats(F.fitToTime({ mode: "run", kind, level, min, ease: 2 }), F.levelPaces(level)).hardShare;
        assert.ok(eased <= F.HARD_CAP[level] - 0.1 + 1e-9, `${level} ${kind} ${min}`);
        assert.ok(eased <= base + 1e-9);
      }
    }
  }
});

test("이름표: 400m × 4 · 1:2 × 8 처럼", () => {
  assert.match(F.fitLabel(F.fitToTime({ mode: "run", kind: "interval", level: 6, min: 20 })), /^400m × \d+$/);
  assert.match(F.fitLabel(F.fitToTime({ mode: "run", kind: "walkrun", level: 1, min: 30, ratio: "1:2" })), /^1:2 × \d+$/);
  assert.match(F.fitTitle(F.fitToTime({ mode: "walk", kind: "brisk", speed: "brisk", min: 30 })), /빠르게 걷기 30분/);
});

test("수준 고르기 그림 답 → 수준 9단계 · LevelIndex ↔ FitLevel", () => {
  assert.equal(F.levelFromAnswer("notYet"), 0);
  assert.equal(F.levelFromAnswer("1to5"), 1);
  assert.equal(F.levelFromAnswer("10to20"), 2);
  assert.equal(F.levelFromAnswer("30plus"), 3);
  assert.equal(F.levelFromAnswer("record10k", { km: 10, sec: 55 * 60 }), 5);
  assert.equal(F.levelFromAnswer("record10k", { km: 5, sec: 20 * 60 }), 7);
  assert.equal(F.levelFromAnswer("record10k"), 3);
  assert.equal(F.RUN_ANSWERS.length, 5);
  for (const level of L.LEVELS) {
    assert.equal(F.toFitLevel(level.index), level.index + 3);
    assert.equal(F.toLevelIndex(F.toFitLevel(level.index)), level.index);
  }
  assert.equal(F.toLevelIndex(2), null);
  assert.equal(F.engineLevel(1), 0);
});

// ── 블록 줄 ──
const runBlock = (id, kind, min, level = 5) => ({ id, kind: "run", title: kind, min, workout: F.fitToTime({ mode: "run", kind, level, min }) });
const line = (blocks) => ({ id: "l1", date: "2026-12-11", slot: null, blocks, updatedAt: 0 });

test("fitLine: 비율대로 줄이고 · 준비/마무리 최소 3분 · 달리기는 다시 만듦 · 제안 블록은 셈 밖", () => {
  const original = line([
    { id: "w", kind: "warmup", title: "준비", min: 8, routineId: "warmup-8", moves: [{ moveId: "leg-swing", sec: 30, sets: 2, restSec: 10 }] },
    runBlock("r", "tempo", 30),
    { id: "s", kind: "strength", title: "근력", min: 15, moves: [{ moveId: "squat", reps: 15, sets: 2, restSec: 30 }] },
    { id: "c", kind: "cooldown", title: "마무리", min: 5 },
    { id: "x", kind: "cooldown", title: "제안", min: 10, suggested: true },
  ]);
  assert.equal(B.lineMinutes(original), 58);
  const fitted = F.fitLine(original, 30, { now: 5 });
  assert.equal(B.lineMinutes(fitted), 30);
  const by = Object.fromEntries(fitted.blocks.map((block) => [block.id, block]));
  assert.ok(by.w.min >= 3 && by.c.min >= 3);
  assert.equal(by.x.min, 10);
  assert.equal(by.r.workout.min, by.r.min);
  assert.equal(problem(by.r.workout, F.levelPaces(5), F.HARD_CAP[5]), null);
  assert.ok(by.s.moves[0].reps < 15);
  assert.equal(fitted.updatedAt, 5);
  const longer = F.fitLine(original, 90);
  assert.equal(B.lineMinutes(longer), 90);
  // 최소보다 작게 줄이라고 해도 준비 · 마무리 3분은 지킴.
  const tiny = F.fitLine(original, 12);
  const tinyBy = Object.fromEntries(tiny.blocks.map((block) => [block.id, block]));
  assert.ok(tinyBy.w.min >= 3 && tinyBy.c.min >= 3);
});

test("fitLine: 걷뛰 비율 · 걷기 빠르기를 지켜서 다시 만듦", () => {
  const walkrun = { id: "r", kind: "run", title: "걷뛰", min: 30, workout: F.fitToTime({ mode: "run", kind: "walkrun", level: 1, min: 30, ratio: "2:1" }) };
  const walk = { id: "k", kind: "walk", title: "걷기", min: 30, workout: F.fitToTime({ mode: "walk", kind: "interval", speed: "fast", min: 30 }) };
  const fitted = F.fitLine(line([walkrun, walk]), 40);
  assert.equal(B.lineMinutes(fitted), 40);
  assert.equal(F.ratioOf(fitted.blocks[0].workout.steps), "2:1");
  assert.equal(fitted.blocks[1].workout.speed, "fast");
});

test("suggestAround: 조깅 → 5분 가볍게 · 인터벌/템포 → 동적 12분 · 걷기 → 3분(블록에는 lib/kit 틀 id 만)", () => {
  const easy = F.suggestAround(runBlock("a", "easy", 30));
  assert.equal(easy.before.routineId, "warmup-easy-5");
  assert.equal(easy.after.routineId, "cooldown-stretch-5");
  assert.equal(easy.before.min, 5);
  assert.ok(easy.before.suggested && easy.after.suggested);
  assert.equal(easy.before.kind, "warmup");
  assert.equal(easy.after.kind, "cooldown");
  for (const kind of ["interval", "tempo"]) {
    const hard = F.suggestAround(runBlock("b", kind, 40));
    assert.equal(hard.before.routineId, "warmup-interval-12");
    assert.equal(hard.before.min, 12);
    assert.equal(hard.after.routineId, "cooldown-full-10");
  }
  const walk = F.suggestAround({ id: "c", kind: "walk", title: "걷기", min: 30, workout: F.fitToTime({ mode: "walk", kind: "easy", min: 30 }) });
  assert.equal(walk.before.min, 3);
  assert.equal(walk.after.min, 3);
  assert.equal(F.suggestAround({ id: "d", kind: "strength", title: "근력", min: 10 }), null);
  // 입문 · 초급은 기본으로 들어가 있음(suggested 아님).
  assert.equal(F.suggestAround(runBlock("e", "easy", 30), { auto: true }).before.suggested, false);
  assert.ok(F.autoInsertDefault(4) && !F.autoInsertDefault(5));
  // 블록에는 틀 id 만: 동작 줄 · 자리 · 도구 칸이 없어요(§64-3 다 · 64-8).
  for (const block of [easy.before, easy.after, walk.before, walk.after]) {
    assert.deepEqual(Object.keys(block).sort(), ["id", "kind", "min", "routineId", "suggested", "title"]);
    assert.ok(!/\d+분/.test(block.title), `제목에 목표 분 없음: ${block.title}`);
  }
});

test("withSuggestions: 앞뒤에 이미 준비 · 마무리가 있으면 넣지 않음", () => {
  const withOne = F.withSuggestions(line([runBlock("r", "interval", 30)]));
  assert.deepEqual(withOne.blocks.map((block) => block.kind), ["warmup", "run", "cooldown"]);
  assert.equal(B.lineMinutes(withOne), 30);
  const again = F.withSuggestions(withOne);
  assert.equal(again.blocks.length, 3);
  const accepted = F.acceptSuggestion(withOne, withOne.blocks[0].id);
  assert.equal(B.lineMinutes(accepted), 42);
});

// ── 오늘 N분 ──
test("오늘 N분: 추천 1 + 다른 것 2 · 오늘 플랜 종류가 먼저(★)", () => {
  const result = F.quickPick({ min: 30, level: 5, planKind: "tempo" });
  assert.equal(result.pick.kind, "tempo");
  assert.ok(result.pick.star);
  assert.equal(result.others.length, 2);
  assert.ok(result.others.every((option) => option.kind !== "tempo"));
  assert.equal(result.pick.workout.min, 30);
});

test("오늘 N분: 어제 강했으면 오늘 강한 것 빼기 · 힘들었으면 회복 먼저", () => {
  const hard = new Set(["tempo", "interval", "race", "lsd"]);
  const afterHard = F.quickPick({ min: 30, level: 5, planKind: "interval", yesterday: "interval" });
  for (const option of [afterHard.pick, ...afterHard.others]) assert.ok(!hard.has(option.kind), option.kind);
  const tired = F.quickPick({ min: 30, level: 5, feel: "hard" });
  assert.equal(tired.pick.kind, "recovery");
  const fresh = F.quickPick({ min: 30, level: 5, feel: "easy" });
  assert.ok(hard.has(fresh.pick.kind));
});

test("오늘 N분: 짧은 시간이면 LSD 빠짐 · 시간이 남으면 근력 10분 더하기", () => {
  const short = F.quickPick({ min: 20, level: 5 });
  assert.ok([short.pick, ...short.others].every((option) => option.kind !== "lsd"));
  const long = F.quickPick({ min: 60, level: 5, feel: "hard" });
  assert.equal(long.pick.kind, "recovery");
  assert.equal(long.pick.min, 40);
  assert.deepEqual(long.addStrength, { min: 10, routineId: "strength-beginner-10" });
  assert.equal(F.quickPick({ min: 30, level: 5 }).addStrength, null);
  const first = F.quickPick({ min: 20, level: 0 });
  assert.equal(first.pick.mode, "walk");
  assert.equal(first.others.length, 2);
  const walker = F.quickPick({ min: 30, level: 5, mode: "walk", speed: "brisk" });
  assert.ok([walker.pick, ...walker.others].every((option) => option.mode === "walk"));
});

// ── 느낌 ──
test("느낌 한 번 → 다음 훈련을 한 단계(시간 · 힘든 몫 · 걷뛰 비율 · 걷기 빠르기)", () => {
  const tempo = { mode: "run", kind: "tempo", level: 5, min: 30 };
  assert.deepEqual(F.adjustAfterFeel(tempo, "right"), { input: tempo, change: null });
  const harder = F.adjustAfterFeel(tempo, "hard");
  assert.equal(harder.change, "hard");
  assert.equal(harder.input.ease, 1);
  assert.equal(F.adjustAfterFeel(harder.input, "easy").input.ease, 0);
  assert.equal(F.adjustAfterFeel(tempo, "easy").input.min, 35);
  const easy = { mode: "run", kind: "easy", level: 5, min: 30 };
  assert.equal(F.adjustAfterFeel(easy, "hard").input.min, 25);
  const recovery = { mode: "run", kind: "recovery", level: 5, min: 40 };
  assert.equal(F.adjustAfterFeel(recovery, "easy").input.min, 40);
  const walkrun = { mode: "run", kind: "walkrun", level: 1, min: 30, ratio: "1:2" };
  assert.equal(F.adjustAfterFeel(walkrun, "easy").input.ratio, "1:1");
  assert.equal(F.adjustAfterFeel(walkrun, "hard").input.ratio, "30s:2");
  const walk = { mode: "walk", kind: "easy", speed: "easy", min: 30 };
  assert.equal(F.adjustAfterFeel(walk, "easy").input.speed, "brisk");
  assert.equal(F.adjustAfterFeel(walk, "hard").input.min, 25);
});

// ── 프로그램 ──
test("프로그램: 초보 7 + 걷기 3(겹치는 것 하나로) · 주 2번/3번", () => {
  const beginner = D.PROGRAMS.filter((program) => program.groups.includes("beginner"));
  const walk = D.PROGRAMS.filter((program) => program.groups.includes("walk"));
  assert.equal(beginner.length, 7);
  assert.equal(walk.length, 3);
  assert.equal(new Set(D.PROGRAMS.map((program) => program.id)).size, D.PROGRAMS.length);
  assert.equal(D.PROGRAMS.length, 8);
  const endless = D.PROGRAMS.filter((program) => program.repeat);
  assert.deepEqual(endless.map((program) => program.id), ["easy-2x"]);
  for (const program of D.PROGRAMS) {
    assert.equal(program.weeks.length, program.repeat ? program.weeks.length : program.length, program.id);
    for (const week of program.weeks) {
      assert.equal(week.s3.length, 3);
      assert.equal(week.s2.length, 2);
    }
  }
});

test("프로그램: 주마다 늘리는 양 10% 안쪽(엔진이 지킴) · 모든 회차가 합격", () => {
  const bad = [];
  let sessions = 0;
  for (const program of D.PROGRAMS) {
    for (const perWeek of [2, 3]) {
      const weeks = F.programWeeks(program, perWeek);
      assert.equal(weeks.length, program.weeks.length);
      // 완주 날(goalKm) 회차 하나만 10% 셈에서 빠져요(⑱-2).
      const totals = weeks.map((week) => week.filter((spec) => spec.goalKm == null).reduce((sum, spec) => sum + spec.min, 0));
      for (let i = 1; i < totals.length; i += 1) assert.ok(totals[i] <= totals[i - 1] * 1.1 + 1e-9, `${program.id} ×${perWeek} ${i + 1}주 ${totals[i - 1]} → ${totals[i]}`);
      weeks.forEach((week, w) => week.forEach((spec, index) => {
        const workout = F.programWorkout(program, perWeek, w + 1, index);
        assert.equal(workout.source, "program");
        assert.equal(workout.ref, program.id);
        const level = spec.level ?? 0;
        const why = problem(workout, F.levelPaces(level), spec.mode === "walk" ? F.WALK_HARD_CAP : F.HARD_CAP[level]);
        if (why) bad.push(`${program.id} ${w + 1}주 ${index} — ${why}`);
        sessions += 1;
      }));
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(sessions > 200, String(sessions));
});

test("프로그램: 끝없는 주 2번 가볍게는 반복 주 · 블록으로 넣으면 program 칸", () => {
  const program = D.PROGRAMS.find((item) => item.id === "easy-2x");
  assert.deepEqual(F.programWeek(program, 2, 1), F.programWeek(program, 2, 1 + program.weeks.length * 5));
  const finite = D.PROGRAMS.find((item) => item.id === "first-run-8");
  assert.equal(F.programWeek(finite, 3, 9), null);
  const block = F.programBlock(finite, 3, 2, 1, "b1");
  assert.deepEqual(block.program, { id: "first-run-8", week: 2, index: 1 });
  assert.equal(block.min, block.workout.min);
  assert.ok(["run", "walk"].includes(block.kind));
  // 처음 달리기 8주 끝 = 30분 이어 달리기.
  const last = F.programWorkout(finite, 3, 8, 2);
  const longest = Math.max(...last.steps.filter((step) => step.kind === "easy").map((step) => step.min ?? 0));
  assert.ok(longest >= 30, String(longest));
});
