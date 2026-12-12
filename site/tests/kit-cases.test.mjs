// lib/kit 시험 값 40개(§64-7 · 64-10 5): 사이트 · 앱이 같은 날 · 같은 조합 · 같은 최근 기록이면 같은 목록.
// fixtures/kit-cases.json 의 input → 지금 코드의 결과가 expect 와 꼭 같아야 해요. 앱 복사본도 같은 파일을 돌려요.
// 자료 = data/moves/moves.json 판 2 + routines.json 판 2(어댑터 tests/support/routines-kit.mjs) — 자료가 바뀌면 scripts/kit-cases-gen.mjs 로 값을 다시 만들어요.
//   node --experimental-strip-types --test tests/kit*.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const K = await import("../lib/kit/index.ts");
const { KIT_MOVES: moves, KIT_ROUTINES: routines } = await import("./support/kit-data.mjs");
const { cases } = JSON.parse(await readFile(new URL("./fixtures/kit-cases.json", import.meta.url), "utf8"));

/** 한 경우를 돌려 비교할 값으로. */
function run(fn, input) {
  const args = { moves, routines, ...input };
  if (fn === "warmup") {
    const out = K.buildWarmup(args);
    return { template: out.template, moves: out.items.map((item) => item.move), seconds: out.seconds, suggest: out.suggest };
  }
  if (fn === "cooldown") {
    const out = K.buildCooldown(args);
    return { template: out.template, moves: out.items.map((item) => item.move), seconds: out.seconds };
  }
  if (fn === "strength") {
    const out = K.buildStrength(args);
    return { moves: out.items.map((item) => item.move), seconds: out.seconds };
  }
  if (fn === "swap") return { moves: K.swapCandidates(input.id, args) };
  if (fn === "easier") {
    const out = K.easierOf(input.id, args, input.value);
    return out.kind === "move" ? { moves: [out.move] } : { moves: [out.move], half: out.value };
  }
  throw new Error(`모르는 fn ${fn}`);
}

test("시험 값: 40개 · id 겹침 없음 · 준비 · 마무리 · 근력 · 바꾸기 · 쉬운 걸로가 다 있음", () => {
  assert.equal(cases.length, 40);
  assert.equal(new Set(cases.map((item) => item.id)).size, 40);
  for (const fn of ["warmup", "cooldown", "strength", "swap", "easier"]) assert.ok(cases.some((item) => item.fn === fn), fn);
});

for (const item of cases) {
  test(`시험 값 ${item.id}: 같은 입력 → 같은 목록`, () => {
    assert.deepEqual(run(item.fn, item.input), item.expect);
  });
}
