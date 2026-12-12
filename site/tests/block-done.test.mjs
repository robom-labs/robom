// [했어요] 블록별 맞추기: 앱 블록 줄 하루(blockResults)는 그 안의 id 로 플랜 블록을 "했음"으로 봐요(lib/records/match.ts).
//   node --experimental-strip-types --test tests/block-done.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const R = await import("../lib/records/index.ts");

const NOW = Date.UTC(2026, 11, 12, 3, 0, 0);
const base = (over = {}) => ({ id: "app:t-seq1", date: "2026-12-12", km: 5, sec: 1800, from: "timer", origin: "timer", kind: "run", at: NOW, ...over });
const results = [
  { id: "b-warm", kind: "warmup", planned_sec: 600, actual_sec: 610, done: true },
  { id: "b-run", kind: "run", planned_sec: 1800, actual_sec: 1850, done: true },
  { id: "b-rest", kind: "rest", planned_sec: 120, actual_sec: 120, done: true },
  { id: "b-str", kind: "strength", planned_sec: 900, actual_sec: 0, done: false },
];

test("블록 줄 하루: done 인 블록만 했음 · 건너뛴 블록(done:false)은 아님 · 쉬기 블록은 했음 표시 대상 아님", () => {
  const done = R.doneBlocks([base({ blockResults: results })]);
  assert.deepEqual([...done].sort(), ["b-run", "b-warm"]);
});

test("예전 한 블록 기록(blockId)과 같이 써도 둘 다 셈", () => {
  const done = R.doneBlocks([base({ blockResults: results }), base({ id: "q-1", from: "quick", origin: "manual", blockId: "b-easy" })]);
  assert.deepEqual([...done].sort(), ["b-easy", "b-run", "b-warm"]);
});

test("블록 줄 하루 기록은 \"이 훈련 했어요?\"를 다시 묻지 않음(이미 블록마다 이어짐)", () => {
  const lines = [{ id: "l", date: "2026-12-12", slot: null, blocks: [{ id: "x-run", kind: "run", title: "편하게", min: 30, suggested: false }] }];
  assert.ok(R.matchCandidate(base({ origin: "watch", from: "watch" }), lines), "블록 결과 없는 워치 기록은 물음(그대로)");
  assert.equal(R.matchCandidate(base({ blockResults: results }), lines), null);
});
