// 트랙 그림(⑯-4) 계산 시험 — components/train/track-geometry.ts. 빌드 없이 .ts 를 바로 불러온다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const G = await import("../components/train/track-geometry.ts");
const E = await import("../lib/plan-engine/index.ts");
const { RUN_WORKOUTS } = await import("../data/train-v2/run-workouts.ts");

test("한 바퀴: 출발선 = 아래 가운데, 시계 반대 방향(아래 → 오른쪽 → 위 → 왼쪽), 약 400m", () => {
  const p0 = G.pointAt(0);
  assert.equal(p0.x, 0);
  assert.equal(p0.y, G.RADIUS);
  assert.ok(G.pointAt(0.05).x > 0, "오른쪽으로 출발");
  assert.ok(Math.abs(G.pointAt(0.5).y + G.RADIUS) < 1e-9, "반 바퀴 = 위 직선");
  assert.ok(G.pointAt(0.75).x < 0, "왼쪽 곡선");
  assert.ok(Math.abs(2 * G.STRAIGHT + 2 * Math.PI * G.RADIUS - 400) < 2, "약 400m(1레인 연석 기준)");
  const end = G.pointAt(0.999999);
  assert.ok(Math.abs(end.x) < 0.01 && Math.abs(end.y - G.RADIUS) < 0.01, "도착 = 출발선");
});

test("훈련 90개 전부 저절로 그려짐: 구간이 바퀴를 빈틈없이 채우고, 짧은 구간도 보이고, 구간 번호가 steps 와 같음", () => {
  assert.ok(RUN_WORKOUTS.length >= 72);
  for (const workout of RUN_WORKOUTS) {
    const paces = E.paceSetFor10k(E.LEVELS[workout.level].basis10k);
    const { pieces, marks, totalSec } = G.layout(workout.steps, E.paceOf(paces));
    assert.ok(totalSec > 0 && pieces.length > 0, workout.id);
    assert.equal(pieces[0].t0, 0);
    assert.ok(Math.abs(pieces[pieces.length - 1].t1 - 1) < 1e-9, `${workout.id} 한 바퀴`);
    for (let i = 1; i < pieces.length; i += 1) assert.ok(Math.abs(pieces[i].t0 - pieces[i - 1].t1) < 1e-12);
    for (const piece of pieces) assert.ok(piece.t1 - piece.t0 >= 0.006 - 1e-9, `${workout.id} 짧은 구간`);
    assert.deepEqual(marks.map((mark) => mark.no), workout.steps.map((_, i) => i + 1));
    // 반복은 줄무늬: 본 구간 reps 개 + 사이 reps-1 개.
    workout.steps.forEach((step, i) => {
      const group = pieces.filter((piece) => piece.no === i + 1);
      const reps = step.reps ?? 1;
      assert.equal(group.length, step.rest ? reps * 2 - 1 : reps, `${workout.id} #${i + 1}`);
    });
  }
});

test("강도 = 줄 수(1 · 2 · 3) · 색 이름은 훈련 색 한 벌 · 달리는 중 지금 구간", () => {
  assert.deepEqual([1, 2, 3].map((effort) => G.laneOffsets(effort, 2).length), [1, 2, 3]);
  assert.deepEqual([...new Set(Object.values(G.KIND_TONE))].sort(), ["easy", "interval", "lsd", "race", "rest", "tempo"]);
  const { pieces } = G.layout([{ kind: "warmup", min: 10, effort: 1 }, { kind: "interval", m: 400, effort: 3, reps: 8, rest: { kind: "jog", min: 1.5, effort: 1 } }, { kind: "cooldown", min: 10, effort: 1 }], E.paceOf(E.paceSetFor10k(3000)));
  assert.equal(G.pieceAt(pieces, 0), 0);
  assert.equal(pieces[G.pieceAt(pieces, 0.5)].no, 2);
  assert.equal(G.pieceAt(pieces, 1), pieces.length - 1);
  assert.match(G.arcPath(0, 0.25, 0), /^M0 36\.5L/);
  assert.equal(G.ariaOf([{ kind: "interval", m: 400, effort: 3, reps: 8 }], E.STEP_NAME), "인터벌 400m × 8");
});
