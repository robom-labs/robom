// 루틴 24 자료(data/moves/routines.json, ⑱-17): 준비 6 · 마무리 6 · 드릴 4 · 근력 8, 모든 동작 id 가 사전에 있음,
// 값 단위가 그 동작 기준과 같음, 잰 시간이 적어 둔 분 ±20% 안, 묶음에 맞는 동작, 금지 말끝 없음.
//   node --experimental-strip-types --test tests/routines.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = async (name) => JSON.parse(await readFile(new URL(`../data/moves/${name}`, import.meta.url), "utf8"));
const { moves } = await read("moves.json");
const { routines } = await read("routines.json");
const byId = new Map(moves.map((move) => [move.id, move]));
const KIND_COUNTS = { warmup: 6, cooldown: 6, drill: 4, strength: 8 };
// 루틴 묶음마다 넣어도 되는 동작 묶음.
const ALLOWED = { warmup: ["warmup", "drill", "strength"], cooldown: ["stretch", "foam", "warmup"], drill: ["drill", "warmup", "strength"], strength: ["strength", "warmup"] };
const BANNED = /(입니다|있습니다|드려요|수 있어요)/;
// 시간 셈은 data/moves/routines.ts 와 같다(바꾸면 둘 다).
const SWITCH_SEC = 10;
const itemSeconds = (item) => {
  const dose = byId.get(item.move).dose;
  const work = item.sec ?? (item.reps != null ? item.reps * (dose.tempoSec ?? 3) : item.m * 1);
  return item.sets * (work * (dose.perSide ? 2 : 1) + (item.restSec ?? 0)) + SWITCH_SEC;
};

test("루틴: 24개 · 준비 6 · 마무리 6 · 드릴 4 · 근력 8", () => {
  assert.equal(routines.length, 24);
  for (const [kind, count] of Object.entries(KIND_COUNTS)) assert.equal(routines.filter((routine) => routine.kind === kind).length, count, kind);
});

test("루틴: id 겹침 없음(kebab) · 이름은 묶음 안에서 겹치지 않음 · 분은 양의 정수", () => {
  assert.equal(new Set(routines.map((routine) => routine.id)).size, routines.length);
  for (const routine of routines) {
    assert.match(routine.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, routine.id);
    assert.ok(routine.name && routine.name.length <= 10, routine.id);
    assert.ok(Number.isInteger(routine.minutes) && routine.minutes > 0 && routine.minutes <= 30, routine.id);
  }
  for (const kind of Object.keys(KIND_COUNTS)) {
    const names = routines.filter((routine) => routine.kind === kind).map((routine) => routine.name);
    assert.equal(new Set(names).size, names.length, kind);
  }
});

test("루틴: 모든 동작이 사전에 있고 묶음에 맞음 · 값 단위 = 동작 기준 단위 · 숫자 올바름", () => {
  for (const routine of routines) {
    assert.ok(routine.items.length >= 3, `${routine.id} 동작 수`);
    for (const item of routine.items) {
      const move = byId.get(item.move);
      assert.ok(move, `${routine.id} → 없는 동작 ${item.move}`);
      assert.ok(ALLOWED[routine.kind].includes(move.group), `${routine.id} 에 ${move.group} 동작 ${item.move}`);
      const units = ["reps", "sec", "m"].filter((unit) => item[unit] !== undefined);
      assert.deepEqual(units, [move.dose.unit], `${routine.id} ${item.move} 단위`);
      const value = item[move.dose.unit];
      assert.ok(Number.isInteger(value) && value > 0, `${routine.id} ${item.move} 값`);
      assert.ok(Number.isInteger(item.sets) && item.sets >= 1 && item.sets <= 5, `${routine.id} ${item.move} 세트`);
      if (item.restSec !== undefined) assert.ok(Number.isInteger(item.restSec) && item.restSec > 0 && item.restSec <= 90, `${routine.id} ${item.move} 쉬기`);
    }
  }
});

test("루틴: 잰 시간이 적어 둔 분 ±20% 안", () => {
  for (const routine of routines) {
    const minutes = routine.items.reduce((sum, item) => sum + itemSeconds(item), 0) / 60;
    assert.ok(Math.abs(minutes - routine.minutes) <= routine.minutes * 0.2, `${routine.id}: ${minutes.toFixed(1)}분 / ${routine.minutes}분`);
  }
});

test("루틴: 금지 말끝 없음", () => {
  for (const routine of routines) assert.doesNotMatch(routine.name, BANNED, routine.id);
});
