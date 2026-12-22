// 결산 포스터(lib/records/year-poster.ts): 올해 달리기만 · 숫자는 기록에서만(10km 가 없으면 그 칸 없음) · 선은 파일 선만.
//   node --experimental-strip-types --test tests/year-poster.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const P = await import("../lib/records/year-poster.ts");
const run = (over = {}) => ({ id: Math.random().toString(36), date: "2026-12-01", km: 5, sec: 1800, from: "quick", kind: "run", at: 0, ...over });

test("기록이 없으면 포스터 없음 · 지난해 · 걷기 · 근력은 안 셈", () => {
  assert.equal(P.yearPoster([], "2026-12-22"), null);
  assert.equal(P.yearPoster([run({ date: "2025-12-30" }), run({ kind: "walk" }), run({ kind: "strength", km: 0 })], "2026-12-22"), null);
});

test("올해 거리 · 달린 날 · 10km · 가장 길게", () => {
  const m = P.yearPoster([run({ date: "2026-03-01", km: 10, sec: 3130 }), run({ date: "2026-03-01", km: 2 }), run({ date: "2026-05-02", km: 21.1, sec: 7600 }), run({ date: "2026-12-23", km: 9 })], "2026-12-22");
  assert.equal(m.year, 2026);
  assert.equal(m.kmText, "33.1");
  assert.deepEqual(m.stats, [{ value: "2", label: "달린 날" }, { value: "52:10", label: "10km" }, { value: "21.1", label: "가장 길게(km)" }]);
  assert.match(m.alt, /2026 결산 33\.1km/);
  assert.deepEqual(m.lines, []);
});

test("10km 기록이 없으면 그 칸을 빼고, 선은 파일 선만 그림", () => {
  const line = [[37.55, 126.9], [37.56, 126.91], [37.57, 126.9]];
  const m = P.yearPoster([run({ km: 6, line }), run({ km: 4 })], "2026-12-22");
  assert.deepEqual(m.stats.map((s) => s.label), ["달린 날", "가장 길게(km)"]);
  assert.equal(m.lines.length, 1);
  const paths = P.posterPaths(m, { x: 0, y: 0, w: 100, h: 100 });
  assert.equal(paths[0].length, 3);
  assert.ok(paths[0].every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100));
});
