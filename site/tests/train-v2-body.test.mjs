// 훈련 v2 › 근육 지도 · 식판 자료 시험 — MASTER_PLAN_V2 3-6 · ⑥-3 · 결정 표 "식판 밥 칸".
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const M = await import("../data/train-v2/muscle-map.ts");
const T = await import("../data/train-v2/diet-tray.ts");
const G = await import("../data/train-v2/gym-routines.ts");
const OLD = await import("../data/train-gym.ts");

test("근육 지도: 부위 13곳 · 앞 7 뒤 6 · 부위마다 이름 + 러닝에 좋은 점 한 줄", () => {
  assert.equal(M.MUSCLE_MAP.length, 13);
  assert.equal(new Set(M.MUSCLE_MAP.map((part) => part.key)).size, 13);
  assert.deepEqual(M.MAP_VIEWS.map((view) => [view.view, view.name, view.parts.length]), [["front", "앞", 7], ["back", "뒤", 6]]);
  for (const part of M.MUSCLE_MAP) {
    assert.ok(part.name.length >= 1 && part.name.length <= 8, `${part.key} 이름`);
    assert.ok(part.good.length >= 8 && part.good.length <= 32 && !part.good.includes("\n"), `${part.key} 좋은 점 한 줄: ${part.good}`);
    assert.ok(part.dot[0] > 0 && part.dot[0] < 100 && part.dot[1] > 0 && part.dot[1] < 100, `${part.key} 점 자리`);
    assert.equal(part.img, `/train/muscle/${part.key}.webp`);
    assert.equal(M.mapPart(part.key), part);
    for (const name of part.moves) assert.ok(OLD.MOVES.some((move) => move.name === name && move.muscle === part.key), `${part.key} 동작 ${name}`);
  }
  assert.equal(M.MUSCLE_MAP.flatMap((part) => part.moves).length, OLD.MOVES.length, "동작은 부위 하나에만");
  assert.ok(M.MAP_CREDIT.includes("CC BY 4.0") && M.MAP_CREDIT.includes("BodyParts3D"), "그림 출처 줄");
  assert.ok(M.isMuscle("gmax") && !M.isMuscle("arm"));
});

test("근육 지도: 루틴 20개가 모두 빛나는 부위를 갖고, 세기는 0~1", () => {
  assert.ok(G.GYM_ROUTINES.length >= 20);
  for (const routine of G.GYM_ROUTINES) {
    const lit = M.routineLit(routine);
    assert.ok(lit.length >= 1, routine.id);
    assert.equal(lit[0].level, 1, `${routine.id}: 가장 많이 쓰는 부위 = 1`);
    assert.equal(new Set(lit.map((row) => row.key)).size, lit.length);
    for (const row of lit) {
      assert.ok(M.isMuscle(row.key) && row.level > 0 && row.level <= 1 && row.sets > 0, `${routine.id} ${row.key}`);
      if (row.role === "main") assert.equal(row.sets, routine.moves.filter((move) => move.part === row.key).reduce((sum, move) => sum + move.sets, 0));
    }
    assert.deepEqual(lit.map((row) => row.sets), [...lit.map((row) => row.sets)].sort((a, b) => b - a), "많이 쓰는 순서");
    for (const move of routine.moves) assert.ok(M.isMuscle(move.part), `${routine.id}: ${move.name} 부위 ${move.part}`);
    assert.ok(lit.filter((row) => row.role === "main").length === new Set(routine.moves.map((move) => move.part)).size);
  }
  // 부위 → 루틴: 짧은 것부터, 그 부위를 정말 쓰는 것만
  const covered = M.MUSCLE_KEYS.filter((key) => M.routinesFor(key).length > 0);
  assert.ok(covered.length >= 10, `루틴이 닿는 부위 ${covered.length}/13`);
  for (const key of covered) {
    const list = M.routinesFor(key);
    assert.ok(list.every((routine) => routine.moves.some((move) => move.part === key)));
    assert.deepEqual(list.map((routine) => routine.minutes), [...list.map((routine) => routine.minutes)].sort((a, b) => a - b));
  }
  assert.deepEqual(M.untouched([]), M.MUSCLE_KEYS);
  const one = G.GYM_ROUTINES[0];
  const left = M.untouched([one]);
  assert.equal(left.length, 13 - new Set(one.moves.map((move) => move.part)).size);
  assert.ok(M.untouched(G.GYM_ROUTINES).length <= 3, "루틴을 다 하면 빠지는 부위가 거의 없어요");
});

test("식판: 훈련 종류 6가지 · 칸 3개 · 밥 칸은 결정 표 그대로(1/4 · 1/3 · 1/2)", () => {
  assert.deepEqual(T.TRAYS.map((tray) => tray.kind), ["rest", "normal", "long", "carbload", "race", "recovery"]);
  assert.deepEqual(T.TRAYS.map((tray) => tray.name), ["쉬는 날", "보통 날", "긴 달리기 날", "대회 전 3일", "대회 날", "회복"]);
  for (const tray of T.TRAYS) {
    assert.deepEqual(Object.keys(tray.parts), ["rice", "protein", "veg"]);
    assert.equal(tray.parts.rice + tray.parts.protein + tray.parts.veg, 12, `${tray.kind} 한 판 = 12칸`);
    assert.ok(tray.parts.protein >= 3, `${tray.kind} 단백질은 1/4 이상`);
    for (const part of ["rice", "protein", "veg"]) {
      assert.equal(tray.foods[part].length, 3);
      for (const food of tray.foods[part]) assert.ok(food.length >= 1 && food.length <= 6 && !/[.!?]/.test(food), `${tray.kind} ${food}: 음식 낱말만`);
    }
    assert.ok(tray.carbPerKg[0] <= tray.carbPerKg[1] && tray.carbPerKg[0] >= 3 && tray.carbPerKg[1] <= 10);
    assert.equal(T.trayOf(tray.kind), tray);
  }
  const rice = (kind) => T.trayOf(kind).parts.rice / 12;
  assert.equal(rice("rest"), 1 / 4);
  assert.equal(rice("normal"), 1 / 3);
  assert.equal(rice("long"), 1 / 2);
  assert.equal(rice("carbload"), 1 / 2);
  assert.equal(T.trayOf("rest").parts.veg, 6, "쉬는 날 = 채소 절반");
  assert.ok(rice("rest") < rice("normal") && rice("normal") < rice("long"), "힘든 날일수록 밥 칸이 커져요");
  assert.equal(T.TRAY_NOTE, "지병이 있으면 의사와 상의해요.");
  assert.deepEqual(T.TRAY_PART_NAME, { rice: "밥", protein: "단백질", veg: "채소" });
});

test("식판 고르기: 플랜의 오늘 훈련 종류로 자동", () => {
  const pick = (day) => T.trayFor({ raceIn: null, ...day });
  assert.equal(pick({ run: null }), "rest");
  assert.equal(pick({ run: null, gym: true }), "rest", "근력만 하는 날 = 밥 1/4");
  for (const run of ["easy", "quality", "recovery", "walkrun", "jog"]) assert.equal(pick({ run }), "normal", run);
  assert.equal(pick({ run: "long" }), "long");
  assert.equal(pick({ run: "race" }), "race");
  assert.equal(pick({ run: null, raceIn: 0 }), "race");
  for (const raceIn of [1, 2, 3]) assert.equal(pick({ run: "easy", raceIn }), "carbload", `대회 ${raceIn}일 전`);
  assert.equal(pick({ run: null, raceIn: 2 }), "carbload");
  assert.equal(pick({ run: "easy", raceIn: 4 }), "normal");
  assert.equal(pick({ run: "long", raceIn: 7 }), "long");
  assert.equal(pick({ run: null, afterBig: true }), "recovery");
  assert.equal(pick({ run: "easy", afterBig: true }), "normal", "달리는 날이면 그날 훈련이 먼저");
  // 엔진이 만드는 훈련 종류를 전부 받아요
  const kinds = ["easy", "long", "recovery", "walkrun", "quality", "jog", "race"];
  for (const run of kinds) assert.ok(T.TRAY_KINDS.includes(pick({ run })), run);
});

test("몸무게 그 자리 입력 · 언제 먹나 띠", () => {
  assert.deepEqual(T.trayGrams("rest", 60), { carb: [240, 240], protein: 85 });
  assert.deepEqual(T.trayGrams("long", 60), { carb: [420, 420], protein: 85 });
  assert.deepEqual(T.trayGrams("carbload", 52), { carb: [365, 415], protein: 75 });
  assert.deepEqual(T.trayGrams("recovery", 70), { carb: [350, 350], protein: 110 });
  for (const bad of [0, 29, 201, Number.NaN, Infinity]) assert.equal(T.trayGrams("rest", bad), null, `몸무게 ${bad}`);
  assert.deepEqual(T.mealStrip(0), []);
  assert.deepEqual(T.mealStrip(40).map((item) => [item.at, item.when]), [[-180, "before"], [-60, "before"], [70, "after"]]);
  assert.deepEqual(T.mealStrip(75).filter((item) => item.when === "during"), [], "75분까지는 달리는 중 간식 없음");
  assert.deepEqual(T.mealStrip(120).map((item) => item.at), [-180, -60, 45, 75, 105, 150]);
  assert.deepEqual(T.mealStrip(120).filter((item) => item.when === "during").map((item) => item.label), ["45분", "75분", "105분"]);
  for (const item of T.mealStrip(150)) assert.ok(item.label.length <= 10 && item.food.length <= 5, `${item.label} ${item.food}`);
});
