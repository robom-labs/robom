// 동작 사전 · 루틴 고치기(⑱-17): 자료 → 약속 자료형 어댑터 · 거르기 · 루틴 시간 합 · ± 규칙 · 내 루틴 저장/원래대로 · 주소.
//   node --experimental-strip-types --test tests/move-routine.test.mjs
import { register } from "node:module";
register("./support/ts-resolve.mjs", import.meta.url);

const assert = (await import("node:assert/strict")).default;
const { readFile } = await import("node:fs/promises");
const { default: test } = await import("node:test");
const M = await import("../lib/moves/index.ts");
const Mine = await import("../lib/moves/mine.ts");
const { routineSeconds: dataRoutineSeconds, ROUTINES } = await import("../data/moves/routines.ts");
const { MUSCLES } = await import("../data/train-gym.ts");

const raw = JSON.parse(await readFile(new URL("../data/moves/moves.json", import.meta.url), "utf8"));
const muscleKeys = new Set(MUSCLES.map((part) => part.key));

test("어댑터: 동작 60개가 약속 자료형(Move)으로 — 기준 하나 · 목적 · 도구 · 쉬운/센 버전 id", () => {
  assert.equal(M.MOVES.length, 60);
  const groups = Object.fromEntries(M.MOVE_GROUPS.map((group) => [group, M.MOVES.filter((move) => move.group === group).length]));
  assert.deepEqual(groups, { warmup: 10, drill: 6, strength: 20, stretch: 16, foam: 8 });
  for (const move of M.MOVES) {
    const units = ["reps", "sec", "m"].filter((key) => move[key] != null);
    assert.equal(units.length, 1, `${move.id}: 기준 하나`);
    const entry = raw.moves.find((item) => item.id === move.id);
    assert.equal(move[entry.dose.unit], entry.dose.value, `${move.id}: 값`);
    assert.equal(move.sets, entry.dose.sets);
    assert.equal(!!move.sides, entry.dose.perSide);
    assert.ok(move.purposes.length > 0 && move.purposes.every((key) => M.PURPOSES.includes(key)), `${move.id}: 목적`);
    assert.ok(M.GEARS.includes(move.gear), `${move.id}: 도구`);
    assert.ok(move.muscles.length > 0 && move.muscles.every((key) => muscleKeys.has(key)), `${move.id}: 근육 키`);
    for (const alt of [move.easier, move.harder]) if (alt) assert.ok(M.moveOf(alt), `${move.id}: ${alt} 사전에 있음`);
    const extra = M.moveExtra(move.id);
    assert.ok(!move.easier || !extra.easierText, `${move.id}: 쉬운 버전은 링크나 글 하나`);
  }
  // 도구 · 목적 짝
  assert.equal(M.moveOf("roll-calf").gear, "foam");
  assert.deepEqual(M.moveOf("squat").purposes, ["knee"]);
  assert.deepEqual(M.moveOf("bridge").purposes, ["hip", "core"]);
});

test("그림: 사진이 있는 동작만 art(가짜 그림 없음) · 근력 표의 하는 법", () => {
  const withArt = M.MOVES.filter((move) => move.art);
  assert.deepEqual(withArt.map((move) => move.id), ["squat"]);
  assert.deepEqual(M.moveOf("squat").art, ["/train/squat-1.webp", "/train/squat-2.webp", "/train/squat-3.webp"]);
  assert.equal(M.moveOf("brisk-walk").art, undefined);
  assert.ok(M.moveExtra("squat").how.length >= 3, "근력 표에 있는 동작은 하는 법");
  assert.deepEqual(M.moveExtra("brisk-walk").how, []);
  assert.equal(M.moveExtra("brisk-walk").easierText, "천천히 걷기");
});

test("어댑터: 루틴 24개(Routine) — 동작 줄 · 되돌려도 같은 자료 · 원본은 그대로", () => {
  assert.equal(M.ROUTINE_LIST.length, 24);
  const before = JSON.stringify(ROUTINES);
  for (const routine of M.ROUTINE_LIST) {
    const data = ROUTINES.find((item) => item.id === routine.id);
    assert.equal(routine.group, data.kind);
    assert.equal(routine.min, data.minutes);
    assert.equal(routine.moves.length, data.items.length);
    routine.moves.forEach((ref, i) => {
      assert.ok(M.moveOf(ref.moveId), `${routine.id}: ${ref.moveId}`);
      assert.equal(typeof ref.restSec, "number");
      const back = M.toRoutineItem(ref);
      const item = data.items[i];
      for (const key of ["move", "reps", "sec", "m", "sets"]) assert.equal(back[key], item[key], `${routine.id}[${i}].${key}`);
      assert.equal(back.restSec, item.restSec ?? 0);
    });
  }
  assert.equal(JSON.stringify(ROUTINES), before, "자료는 그대로");
});

test("루틴 시간 합: 자료 방 셈과 같고, 분 · 시계 글자", () => {
  for (const data of ROUTINES) {
    const routine = M.routineOf(data.id);
    assert.equal(M.routineSeconds(routine.moves), dataRoutineSeconds(data), data.id);
    const minutes = M.routineMinutes(routine.moves);
    assert.ok(Math.abs(minutes - data.minutes) / data.minutes <= 0.35, `${data.id}: ${minutes}분 ≈ ${data.minutes}분`);
  }
  // 한 줄: 세트 × (일 × 양쪽 + 쉬기) + 바꾸는 사이 10초
  assert.equal(M.refSeconds({ moveId: "brisk-walk", sec: 120, sets: 1, restSec: 0 }), 130);
  assert.equal(M.refSeconds({ moveId: "squat", reps: 10, sets: 2, restSec: 30 }), 2 * (10 * (raw.moves.find((m) => m.id === "squat").dose.tempoSec ?? 3) + 30) + 10);
  assert.equal(M.routineSeconds([]), 0);
  assert.equal(M.routineMinutes([]), 0);
  assert.equal(M.clock(0), "0:00");
  assert.equal(M.clock(510), "8:30");
  assert.equal(M.clock(3605), "60:05");
});

test("거르기: 묶음 · 근육 · 목적 · 도구 · 이름/근육 찾기, 겹치면 모두 맞는 것만", () => {
  assert.equal(M.filterMoves(M.MOVES, {}).length, 60);
  assert.equal(M.filterMoves(M.MOVES, { group: "strength" }).length, 20);
  const glute = M.filterMoves(M.MOVES, { muscle: "gmax" });
  assert.ok(glute.length > 0 && glute.every((move) => move.muscles.includes("gmax")));
  const knee = M.filterMoves(M.MOVES, { purpose: "knee" });
  assert.ok(knee.length > 0 && knee.every((move) => move.purposes.includes("knee")));
  const foam = M.filterMoves(M.MOVES, { gear: "foam" });
  assert.ok(foam.length >= 8 && foam.every((move) => move.gear === "foam"));
  const both = M.filterMoves(M.MOVES, { group: "strength", muscle: "gmed", gear: "band" });
  assert.ok(both.length > 0 && both.every((move) => move.group === "strength" && move.muscles.includes("gmed") && move.gear === "band"));
  assert.deepEqual(M.filterMoves(M.MOVES, { q: "스 쿼트" }).map((move) => move.id).sort(), M.MOVES.filter((move) => move.name.replace(/\s/g, "").includes("스쿼트")).map((move) => move.id).sort());
  assert.ok(M.filterMoves(M.MOVES, { q: "종아리" }).some((move) => move.muscles.includes("calf") && !move.name.includes("종아리")), "근육 이름으로도");
  assert.equal(M.filterMoves(M.MOVES, { group: "foam", gear: "dumbbell" }).length, 0);
  assert.equal(M.filterCount({ group: "drill", muscle: "calf", gear: "none" }), 2, "묶음은 거르기 수에 안 셈");
  assert.ok(M.MOVE_MUSCLES.length >= 10 && M.MOVE_MUSCLES.every((key) => M.MOVES.some((move) => move.muscles.includes(key))));
});

test("이 동작이 든 루틴 · 주소", () => {
  const withSquat = M.routinesWith("squat");
  assert.ok(withSquat.length > 0 && withSquat.every((routine) => routine.moves.some((ref) => ref.moveId === "squat")));
  assert.equal(M.movePath("squat"), "/dict/moves/squat/");
  assert.equal(M.routineHref("my-warmup-easy-5"), "/dict/routines/?r=my-warmup-easy-5");
});

test("± 규칙: 횟수 1 · 초 5(1분부터 15) · 거리 5 · 세트 1~10 · 쉬기 0~300", () => {
  const reps = { moveId: "squat", reps: 10, sets: 2, restSec: 30 };
  assert.equal(M.bump(reps, "value", 1).reps, 11);
  assert.equal(M.bump({ ...reps, reps: 1 }, "value", -1).reps, 1);
  assert.equal(M.canBump({ ...reps, reps: 1 }, "value", -1), false);
  const sec = { moveId: "brisk-walk", sec: 55, sets: 1, restSec: 0 };
  assert.equal(M.bump(sec, "value", 1).sec, 60);
  assert.equal(M.bump({ ...sec, sec: 60 }, "value", 1).sec, 75);
  assert.equal(M.bump({ ...sec, sec: 75 }, "value", -1).sec, 60);
  assert.equal(M.bump({ ...sec, sec: 60 }, "value", -1).sec, 55);
  assert.equal(M.bump({ ...sec, sec: 600 }, "value", 1).sec, 600);
  assert.equal(M.bump({ moveId: "a-skip", m: 20, sets: 2, restSec: 0 }, "value", 1).m, 25);
  assert.equal(M.bump(reps, "sets", 1).sets, 3);
  assert.equal(M.canBump({ ...reps, sets: 1 }, "sets", -1), false);
  assert.equal(M.canBump({ ...reps, sets: 10 }, "sets", 1), false);
  assert.equal(M.bump(reps, "rest", -1).restSec, 25);
  assert.equal(M.canBump({ ...reps, restSec: 0 }, "rest", -1), false);
  assert.equal(M.bump({ ...reps, restSec: 60 }, "rest", 1).restSec, 75);
  assert.deepEqual(reps, { moveId: "squat", reps: 10, sets: 2, restSec: 30 }, "원래 줄은 안 바뀜");
  // 사전에서 넣을 때: 그 동작 기준 그대로
  const added = M.refFromMove(M.moveOf("squat"));
  assert.equal(added.reps, M.moveOf("squat").reps);
  assert.equal(added.sets, M.moveOf("squat").sets);
  assert.equal(M.refFromMove(M.moveOf("a-skip")).m, M.moveOf("a-skip").m);
});

/** localStorage 흉내. */
function fakeStorage() {
  const map = new Map();
  return { map, getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), removeItem: (key) => map.delete(key) };
}

test("내 루틴: 고치면 my-<원본> 하나(mine=true) · 기기에 저장 · 새로 읽어도 남음", () => {
  const base = M.routineOf("warmup-easy-5");
  const moves = [base.moves[1], base.moves[0], ...base.moves.slice(2)]; // 순서 바꾸기
  const mine = Mine.makeMine(base, moves);
  assert.equal(mine.id, "my-warmup-easy-5");
  assert.equal(mine.mine, true);
  assert.equal(mine.group, base.group);
  assert.equal(mine.min, M.routineMinutes(moves));
  assert.equal(Mine.baseIdOf(mine.id), base.id);
  const storage = fakeStorage();
  Mine.writeMine(Mine.upsertMine([], mine), storage);
  assert.deepEqual([...storage.map.keys()], [Mine.MY_ROUTINES_KEY], "새 키 하나");
  const again = Mine.readMine(storage);
  assert.equal(again.length, 1);
  assert.deepEqual(again[0].moves, moves);
  const picked = Mine.pickRoutine(base.id, again);
  assert.equal(picked.routine.id, mine.id, "열면 내 것");
  assert.equal(picked.base, base);
  assert.equal(Mine.pickRoutine("my-warmup-easy-5", again).routine.id, mine.id);
  assert.equal(Mine.pickRoutine("nope", again), null);
  assert.ok(!Mine.sameMoves(moves, base.moves));
  assert.ok(Mine.sameMoves(base.moves.map((ref) => ({ ...ref })), base.moves));
  // 같은 루틴을 또 고치면 덮어씀(하나만)
  const twice = Mine.upsertMine(again, Mine.makeMine(base, base.moves.slice(1)));
  assert.equal(twice.length, 1);
  assert.equal(twice[0].moves.length, base.moves.length - 1);
});

test("원래대로: 내 것을 지우면 원본이 그대로 열리고, 다 지우면 키도 지움", () => {
  const base = M.routineOf("strength-core-10");
  const before = JSON.stringify(base);
  const storage = fakeStorage();
  const list = Mine.upsertMine([], Mine.makeMine(base, base.moves.slice(0, 2)));
  Mine.writeMine(list, storage);
  const reset = Mine.removeMine(Mine.readMine(storage), base.id);
  Mine.writeMine(reset, storage);
  assert.equal(storage.map.size, 0, "키 지움");
  assert.equal(Mine.pickRoutine(base.id, Mine.readMine(storage)).routine, base, "원본");
  assert.equal(JSON.stringify(base), before, "원본 자료는 안 바뀜");
});

test("내 루틴 읽기는 망가진 값 · 없는 동작 · 범위 밖을 버려요", () => {
  assert.deepEqual(Mine.parseMine(null), []);
  assert.deepEqual(Mine.parseMine("{not json"), []);
  assert.deepEqual(Mine.parseMine(JSON.stringify({ routines: [{ id: "warmup-easy-5", moves: [] }] })), [], "my- 아닌 id");
  assert.deepEqual(Mine.parseMine(JSON.stringify({ routines: [{ id: "my-nope", moves: [] }] })), [], "원본 없는 루틴");
  const text = JSON.stringify({ routines: [
    { id: "my-warmup-easy-5", name: "내 가볍게", moves: [
      { moveId: "squat", reps: 10, sets: 2, restSec: 30 },
      { moveId: "ghost", reps: 10, sets: 2, restSec: 0 },
      { moveId: "squat", reps: 999, sets: 2, restSec: 0 },
      { moveId: "squat", reps: 10, sets: 0, restSec: 0 },
      { moveId: "brisk-walk", sec: 60, sets: 1, restSec: -5 },
    ] },
    { id: "my-warmup-easy-5", moves: [] },
  ] });
  const list = Mine.parseMine(text);
  assert.equal(list.length, 1, "같은 id 는 하나");
  assert.equal(list[0].name, "내 가볍게");
  assert.equal(list[0].group, "warmup");
  assert.deepEqual(list[0].moves, [{ moveId: "squat", reps: 10, sets: 2, restSec: 30 }]);
  assert.equal(Mine.parseMine(Mine.serializeMine(list))[0].moves.length, 1, "저장 → 읽기 같음");
});

test("주소 목록: 동작 칸 1 + 동작 쪽 60 + 루틴 쪽 1 이 굽기 · 사이트맵에", async () => {
  const routes = await import("../scripts/site-routes.mjs");
  assert.equal(routes.moveRoutes.length, 60);
  for (const path of ["/dict/moves/", "/dict/routines/", "/dict/moves/squat/"]) {
    assert.ok(routes.prerenderRoutes.includes(path), `굽기 ${path}`);
    assert.ok(routes.sitemapRoutes.includes(path), `사이트맵 ${path}`);
  }
  assert.deepEqual(routes.moveRoutes, M.MOVES.map((move) => M.movePath(move.id)));
  const terms = routes.dictTermRoutes.map((path) => path.split("/")[2]);
  assert.ok(!terms.includes("moves") && !terms.includes("routines"), "낱말 주소와 안 겹침");
});
