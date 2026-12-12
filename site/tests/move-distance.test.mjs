// 거리 드릴(MoveRef.m, 예 "A 스킵 20m")이 진행 타이머 · 앱 하루 글까지 이어지는지(#193 · 1m = 1초, data/moves/tempo).
//   node --experimental-strip-types --test tests/move-distance.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const T = await import("../data/moves/tempo.ts");
const R = await import("../data/moves/routines.ts");
const B = await import("../lib/sequence/build.ts");
const Br = await import("../lib/blocks/bridge.ts");
const M = await import("../lib/moves/index.ts");
const { moveOf } = await import("../components/sequence/moves.ts");

const skip = { moveId: "a-skip", m: 20, sets: 2, restSec: 20 };

test("A 스킵 20m × 2: 타이머는 세트마다 20초(1초가 아님) · 사이 쉬기 20초", () => {
  const phases = B.movePhases([skip], moveOf);
  assert.deepEqual(phases.map((p) => [p.type, p.sec]), [["work", 20 * T.SEC_PER_METER], ["rest", 20], ["work", 20 * T.SEC_PER_METER]]);
  assert.equal(phases[0].m, 20, "차례에 거리(m)를 남겨요");
});

test("드릴 루틴을 블록으로: 타이머의 일 초 합 = 루틴 짐작(itemSeconds)의 일 초", () => {
  let checked = 0;
  for (const routine of M.ROUTINE_LIST) for (const ref of routine.moves) {
    if (ref.m == null) continue;
    const work = B.movePhases([ref], moveOf).filter((p) => p.type === "work").reduce((sum, p) => sum + p.sec, 0);
    const item = M.toRoutineItem(ref);
    const sides = moveOf(ref.moveId)?.sides ? 2 : 1;
    assert.equal(work, R.itemSeconds(item) - R.SWITCH_SEC - ref.sets * ref.restSec, `${routine.id} ${ref.moveId}`);
    assert.equal(work, ref.sets * ref.m * T.SEC_PER_METER * sides);
    checked += 1;
  }
  assert.ok(checked >= 5, `거리 드릴 ${checked}`);
});

test("앱 하루 글: 거리 드릴은 m 칸으로 보내고 받아요(블록이 막히지 않음) · reps/sec/m 은 하나만", () => {
  const line = { id: "l", date: "2026-12-12", slot: null, blocks: [{ id: "b", kind: "drill", title: "드릴", min: 6, moves: [skip, { moveId: "high-knees", sec: 20, sets: 2, restSec: 20 }] }] };
  const made = Br.toDayMessage("2026-12-12", [line], moveOf);
  assert.ok(made.ok, JSON.stringify(made));
  const [first, second] = made.msg.lines[0].blocks[0].moves;
  assert.deepEqual({ m: first.m, reps: first.reps, sec: first.sec, repSec: first.repSec }, { m: 20, reps: undefined, sec: undefined, repSec: undefined });
  assert.equal(second.sec, 20);
  assert.deepEqual(Br.parseDayMessage(made.json), made.msg);
  const bad = (patch) => { const copy = structuredClone(made.msg); Object.assign(copy.lines[0].blocks[0].moves[0], patch); return Br.parseDayMessage(JSON.stringify(copy)); };
  assert.equal(bad({ sec: 20 }), null, "m 과 sec 둘 다");
  assert.equal(bad({ reps: 5 }), null, "m 과 reps 둘 다");
  for (const m of [0, -5, 2.5, Br.DAY_LIMITS.moveM + 1, "20"]) assert.equal(bad({ m }), null, `m ${m}`);
  assert.equal(bad({ repSec: 1 }), null, "거리 드릴에 repSec");
  // 루틴 24 전부를 블록으로 보내도 막히지 않아요.
  const all = { id: "all", date: "2026-12-12", slot: null, blocks: M.ROUTINE_LIST.slice(0, 20).map((routine, index) => ({ id: `r${index}`, kind: routine.group === "cooldown" ? "cooldown" : routine.group === "warmup" ? "warmup" : routine.group, title: routine.name, min: routine.min, moves: routine.moves })) };
  const sent = Br.toDayMessage("2026-12-12", [all], moveOf);
  assert.ok(sent.ok, JSON.stringify(sent).slice(0, 200));
});
