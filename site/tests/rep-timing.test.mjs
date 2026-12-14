// 횟수 동작 1회 시간 한 곳(data/moves/tempo · 앱 방 12-12 요청): 루틴 짐작 시간 = 웹 진행 타이머 = 앱으로 보내는 하루 글.
//   node --experimental-strip-types --test tests/rep-timing.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const T = await import("../data/moves/tempo.ts");
const R = await import("../data/moves/routines.ts");
const D = await import("../data/moves/index.ts");
const G = await import("../data/train-v2/gym-routines.ts");
const KD = await import("../lib/kit/dose.ts");
const B = await import("../lib/sequence/build.ts");
const Br = await import("../lib/blocks/bridge.ts");
const { moveOf } = await import("../components/sequence/moves.ts");

test("1회 시간: 동작 값이 있으면 그 값, 없으면 3초 · 헬스 루틴도 같은 3초", () => {
  assert.equal(T.DEFAULT_TEMPO_SEC, 3);
  assert.equal(T.repSec(1.5), 1.5);
  for (const bad of [undefined, null, 0, -1, Number.NaN]) assert.equal(T.repSec(bad), 3);
  assert.equal(G.SEC_PER_REP, T.DEFAULT_TEMPO_SEC);
  assert.equal(R.DEFAULT_TEMPO_SEC, T.DEFAULT_TEMPO_SEC);
  assert.equal(R.SEC_PER_METER, T.SEC_PER_METER);
  // 따라 하기(lib/kit)도 같은 한 곳에서 가져온 값(따로 든 숫자 없음).
  assert.equal(KD.DEFAULT_TEMPO_SEC, T.DEFAULT_TEMPO_SEC);
  assert.equal(KD.SEC_PER_METER, T.SEC_PER_METER);
});

test("다리 앞뒤 흔들기 10번: 짐작 · 타이머 모두 한쪽 15초(왼 · 오른 따로)", () => {
  const phases = B.movePhases([{ moveId: "leg-swing-front", reps: 10, sets: 1, restSec: 0 }], moveOf);
  assert.deepEqual(phases.map((p) => [p.side, p.sec]), [["left", 15], ["right", 15]]);
  assert.equal(R.itemSeconds({ move: "leg-swing-front", reps: 10, sets: 1 }) - R.SWITCH_SEC, 30);
});

// 루틴 틀 판 2(㉑ 21-D2): 드릴 · 풀어 주기는 줄(items)이 정해져 있고, 준비 · 마무리 · 근력은 칸 틀이라 lib/kit 이 뽑은 줄을 본다
// (틀마다 수준 0 · 4 · 8 × 바닥 · 밴드 됨 — 루틴 모두가 들어감).
const { KIT_MOVES, bindKit } = await import("./support/kit-data.mjs");
const K = bindKit(await import("../lib/kit/index.ts"));
function routineItems(routine) {
  if (routine.items) return routine.items;
  const out = [];
  for (const level of [0, 4, 8]) {
    const input = { moves: KIT_MOVES, date: "2026-12-12", minutes: routine.minutes, level, template: routine.id };
    const built = routine.kind === "strength" ? K.buildStrength({ ...input, focus: routine.focus, setup: { floor: true, band: true } })
      : routine.kind === "warmup" ? K.buildWarmup(input) : K.buildCooldown(input);
    out.push(...built.items);
  }
  return out;
}

test("루틴 모두(옛 24 + 판 2 틀)의 모든 횟수 동작: 짐작(itemSeconds)의 일한 초 = 웹 타이머 차례의 초 합", () => {
  let checked = 0;
  for (const routine of R.ROUTINES) for (const item of routineItems(routine)) {
    if (item.reps == null) continue;
    const dose = D.moveById(item.move).dose;
    const phases = B.movePhases([{ moveId: item.move, reps: item.reps, sets: item.sets, restSec: item.restSec ?? 0 }], moveOf);
    const work = phases.filter((p) => p.type === "work").reduce((sum, p) => sum + p.sec, 0);
    const estimate = item.sets * item.reps * T.repSec(dose.tempoSec) * (dose.perSide ? 2 : 1);
    assert.ok(Math.abs(work - estimate) <= item.sets * (dose.perSide ? 2 : 1) * 0.5, `${routine.id} ${item.move}: 타이머 ${work} · 짐작 ${estimate}`);
    checked += 1;
  }
  assert.ok(checked >= 20, `횟수 동작 ${checked}`);
});

test("앱으로 보내는 하루 글: 횟수 동작에 repSec(동작 값), 초 동작에는 없음 · 이상한 repSec 는 받지 않음", () => {
  const line = { id: "l", date: "2026-12-12", slot: null, blocks: [{ id: "b", kind: "warmup", title: "준비", min: 5, moves: [
    { moveId: "leg-swing-front", reps: 10, sets: 1, restSec: 0 },
    { moveId: "squat", reps: 12, sets: 2, restSec: 30 },
    { moveId: "nope", sec: 30, sets: 1, restSec: 0 },
  ] }] };
  const made = Br.toDayMessage("2026-12-12", [line], moveOf);
  assert.ok(made.ok);
  const moves = made.msg.lines[0].blocks[0].moves;
  assert.equal(moves[0].repSec, 1.5);
  assert.equal(moves[1].repSec, T.repSec(D.moveById("squat")?.dose.tempoSec));
  assert.equal("repSec" in moves[2], false);
  assert.deepEqual(Br.parseDayMessage(made.json), made.msg);
  const bad = (patch) => { const copy = structuredClone(made.msg); Object.assign(copy.lines[0].blocks[0].moves[0], patch); return Br.parseDayMessage(JSON.stringify(copy)); };
  for (const repSec of [0, -1, 11, "2"]) assert.equal(bad({ repSec }), null, `repSec ${repSec}`);
  const secMove = structuredClone(made.msg); secMove.lines[0].blocks[0].moves[2].repSec = 2;
  assert.equal(Br.parseDayMessage(JSON.stringify(secMove)), null, "초 동작에 repSec");
});
