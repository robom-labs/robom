// 블록 줄 자료형(lib/blocks/types) 시험 — ⑱-16 · 17 의 약속이 한 벌인지.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const B = await import("../lib/blocks/types.ts");
const L = await import("../lib/plan-engine/levels.ts");

test("수준 9단계: 첫걸음 3 + 입문~선수급 6(plan-engine 수준 + 3)", () => {
  assert.deepEqual(B.FIT_LEVELS, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (const level of L.LEVELS) assert.equal(B.FIT_LEVEL_NAME[level.index + 3], level.name);
  assert.deepEqual(B.FIT_LEVELS.filter(B.isFirstStep), [0, 1, 2]);
  assert.deepEqual(B.FIT_LEVELS.filter(B.easyScreenDefault), [0, 1, 2, 3]);
  assert.ok(B.isFitLevel(8) && !B.isFitLevel(9) && !B.isFitLevel(-1) && !B.isFitLevel(2.5) && !B.isFitLevel("3"));
});

test("종류 · 블록 · 동작 이름표가 빠짐없이", () => {
  for (const kind of B.WALK_KINDS) assert.ok(B.WALK_KIND_NAME[kind]);
  assert.equal(B.WALK_KINDS.length, 6);
  for (const kind of B.RUN_KINDS) assert.ok(B.RUN_KIND_NAME[kind]);
  for (const kind of B.BLOCK_KINDS) assert.ok(B.BLOCK_NAME[kind] && B.BLOCK_COLOR[kind]);
  assert.equal(B.BLOCK_KINDS.length, 7);
  assert.deepEqual(Object.keys(B.MOVE_GROUP_NAME), ["warmup", "drill", "strength", "stretch", "foam"]);
  assert.ok(!B.INDOOR_BLOCKS.includes("run") && !B.INDOOR_BLOCKS.includes("walk"));
  assert.deepEqual([...B.TIME_CELLS], [20, 30, 40, 50, 60, 90]);
});

test("줄 전체 분: 제안(흐린) 블록은 빼고 셈", () => {
  const line = { blocks: [{ min: 8 }, { min: 30 }, { min: 15 }, { min: 5 }, { min: 5, suggested: true }] };
  assert.equal(B.lineMinutes(line), 58);
  assert.equal(B.lineMinutes({ blocks: [] }), 0);
});
