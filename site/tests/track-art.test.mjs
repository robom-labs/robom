// 트랙 그림(⑯-4) 계산 시험 — components/train/track-geometry.ts(견본 v2/canvas/build.py 의 TRK · _stad 를 옮긴 것).
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const G = await import("../components/train/track-geometry.ts");
const E = await import("../lib/plan-engine/index.ts");
const { RUN_WORKOUTS } = await import("../data/train-v2/run-workouts.ts");

test("경기장 한 바퀴: 출발 = 아래 직선 가운데, 화면에서 시계 반대(아래 → 오른쪽 → 위 → 왼쪽)", () => {
  const { pt, arc, L } = G.stadium(100, 50, 80, 20);
  assert.ok(Math.abs(L - (160 + 2 * Math.PI * 20)) < 1e-9);
  assert.deepEqual([pt(0, 20).x, pt(0, 20).y], [100, 70]);
  assert.ok(pt(0.1, 20).x > 100, "오른쪽으로 출발");
  const half = pt(0.5, 20);
  assert.ok(Math.abs(half.x - 100) < 1e-9 && Math.abs(half.y - 30) < 1e-9, "반 바퀴 = 위 직선 가운데");
  assert.ok(pt(0.8, 20).x < 100, "왼쪽 곡선");
  const end = pt(1, 20);
  assert.ok(Math.abs(end.x - 100) < 1e-9 && Math.abs(end.y - 70) < 1e-9, "도착 = 출발선");
  assert.match(arc(0, 1, 20), /^M100\.00 70\.00 L140\.00 70\.00 A20\.00 20\.00 0 0 0 /);
});

test("구간 종류 12가지 = 견본 TRK(강도 줄 수 1~4) · steps 종류가 모두 이어짐", () => {
  assert.equal(Object.keys(G.TRK).length, 12);
  assert.deepEqual(Object.fromEntries(Object.entries(G.TRK).map(([k, v]) => [k, v.lanes])), { w: 1, e: 2, l: 2, t: 3, i: 4, f: 3, j: 1, k: 1, r: 3, R: 4, c: 1, x: 1 });
  for (const kind of Object.keys(E.STEP_NAME)) assert.ok(G.TRK[G.codeOf(kind, 2)], kind);
  assert.equal(G.codeOf("race", 3), "R");
  assert.equal(G.codeOf("race", 2), "r");
  assert.equal(G.codeOf("stride", 2), "f");
});

test("훈련 90개 전부 저절로 그려짐: 한 바퀴를 빈틈없이 · 구간 번호 = steps 순서 · 반복은 줄무늬", () => {
  assert.ok(RUN_WORKOUTS.length >= 72);
  for (const workout of RUN_WORKOUTS) {
    const paces = E.paceSetFor10k(E.LEVELS[workout.level].basis10k);
    const { segs, totalSec } = G.segments(workout.steps, E.paceOf(paces));
    assert.ok(totalSec > 0 && segs.length > 0, workout.id);
    assert.equal(segs[0].t0, 0);
    assert.ok(Math.abs(segs[segs.length - 1].t1 - 1) < 1e-9, `${workout.id} 한 바퀴`);
    for (let i = 1; i < segs.length; i += 1) assert.ok(Math.abs(segs[i].t0 - segs[i - 1].t1) < 1e-12);
    assert.deepEqual(G.groupStarts(segs).map((g) => g.no), workout.steps.map((_, i) => i + 1));
    workout.steps.forEach((step, i) => {
      const reps = step.reps ?? 1;
      assert.equal(segs.filter((seg) => seg.no === i + 1).length, step.rest ? reps * 2 - 1 : reps, `${workout.id} #${i + 1}`);
    });
    // 아주 짧은 구간도 그릴 자리를 받음(최소 길이).
    for (const seg of segs) {
      const [a, b] = G.drawSpan(seg, 0.004, 0.01);
      assert.ok(b - a >= 0.01 - 1e-9, `${workout.id} 짧은 구간`);
    }
  }
});

test("달리는 중 지금 구간 · 화면 읽기 한 줄 · 같은 훈련 = 같은 id", () => {
  const steps = [{ kind: "warmup", min: 10, effort: 1 }, { kind: "interval", m: 400, effort: 3, reps: 8, rest: { kind: "jog", min: 1.5, effort: 1 } }, { kind: "cooldown", min: 10, effort: 1 }];
  const { segs } = G.segments(steps, E.paceOf(E.paceSetFor10k(3000)));
  assert.equal(G.segAt(segs, 0), 0);
  assert.equal(segs[G.segAt(segs, 0.5)].no, 2);
  assert.equal(G.segAt(segs, 1), segs.length - 1);
  assert.equal(segs[1].lanes, 4);
  assert.equal(G.ariaOf([{ kind: "interval", m: 400, effort: 3, reps: 8 }], E.STEP_NAME), "인터벌 400m × 8");
  assert.equal(G.stableId(steps, "mini"), G.stableId(steps, "mini"));
  assert.notEqual(G.stableId(steps, "mini"), G.stableId(steps, "big"));
});

test("가운데 숫자 = 그 훈련의 총 분(구간 합과 1분 넘게 어긋나지 않음, 90개 × 수준 페이스)", () => {
  for (const workout of RUN_WORKOUTS) {
    for (const basis of [75, 55, 35]) {
      const paceOf = E.paceOf(E.paceSetFor10k(basis * 60));
      const { totalSec } = G.segments(workout.steps, paceOf);
      const total = E.totals(workout.steps, paceOf).sec;
      assert.ok(Math.abs(Math.round(totalSec / 60) - total / 60) <= 1, `${workout.id} ${basis}`);
    }
  }
});
