// 근력 루틴 아홉.  node --experimental-strip-types --test tests/train-week-*.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const G = await import("../lib/train-week/gym.ts");
const { moveById } = await import("../data/moves/index.ts");
const { indexMoves, totalSeconds } = await import("../lib/kit/index.ts");
const { KIT_MOVES } = await import("../lib/blocks/kit-data.ts");

const IDS = ["wake", "coreA", "calfA", "leg", "one", "hip", "knee", "ankle", "pelvis"];
const MINS = [10, 15, 20];

test("아홉 루틴 · 네 묶음 · 모르는 id 는 null", () => {
  const groups = G.gymGroups(10);
  assert.deepEqual(groups.map((group) => group.key), ["pre", "post", "rest", "fix"]);
  assert.deepEqual(groups.flatMap((group) => group.items.map((item) => item.id)), IDS);
  for (const group of groups) for (const item of group.items) assert.equal(item.group, group.key);
  assert.equal(G.gymItem("none", 10), null);
});

test("모든 동작: 사전에 있음 · 맨몸 · 필요한 것 없음 · 제자리 · 사전 이름 · 짧은 말 12자 안", () => {
  for (const id of IDS) {
    const item = G.gymItem(id, 10);
    assert.equal(item.moves.length, 4, id);
    assert.equal(new Set(item.moves.map((row) => row.moveId)).size, 4, id);
    for (const row of item.moves) {
      const move = moveById(row.moveId);
      assert.ok(move, row.moveId);
      assert.equal(move.gear, "none", row.moveId);
      assert.equal(move.need, null, row.moveId);
      assert.notEqual(move.space, "lane", row.moveId);
      assert.equal(move.jump, false, row.moveId);
      assert.equal(row.name, move.name);
      assert.ok(row.tip.length > 0 && row.tip.length <= 12, `${row.moveId} "${row.tip}"`);
      assert.equal(row.amount.startsWith("좌우 "), move.dose.perSide, row.moveId);
    }
  }
});

test("분 · 세트 규칙과 실제로 잰 시간 ±20%", () => {
  const byId = indexMoves(KIT_MOVES);
  for (const id of IDS) for (const gymMin of MINS) {
    const item = G.gymItem(id, gymMin);
    const want = item.group === "pre" ? 5 : item.group === "rest" ? Math.max(15, gymMin) : gymMin;
    assert.equal(item.min, want, id);
    assert.equal(item.sets, want <= 5 ? 1 : want <= 10 ? 2 : want <= 15 ? 3 : 4, id);
    const sec = totalSeconds(item.refs.map((ref) => ({ slot: "", move: ref.moveId, reps: ref.reps, sec: ref.sec, sets: ref.sets, restSec: ref.restSec })), byId);
    assert.equal(sec, G.gymSeconds(item.refs));
    assert.ok(Math.abs(sec / (want * 60) - 1) <= 0.2, `${id} ${gymMin}: ${sec}초 / ${want}분`);
  }
});

test("블록으로 바꿨다 되읽어도 같음 · 담을 때 분이 남음 · 다른 블록은 null", () => {
  for (const id of IDS) for (const gymMin of MINS) {
    const item = G.gymItem(id, gymMin);
    const block = JSON.parse(JSON.stringify(G.gymBlock(item)));
    assert.equal(block.kind, "strength");
    assert.equal(block.routineId, `tw:${id}`);
    assert.deepEqual(G.gymOfBlock(block, 10), item);
  }
  const bare = { ...G.gymBlock(G.gymItem("coreA", 10)) };
  delete bare.moves;
  assert.equal(G.gymOfBlock(bare, 20).min, 20);
  assert.equal(G.gymOfBlock({ id: "x", kind: "strength", title: "", min: 10, routineId: "coreA" }, 10), null);
  assert.equal(G.gymOfBlock({ id: "x", kind: "strength", title: "", min: 10, routineId: "tw:nope" }, 10), null);
});
