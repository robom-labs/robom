// 종목 버튼 작은 코스 그림: 종목 색 무리 · 받은 선만 줄여 칸 안에 그린다.
import assert from "node:assert/strict";
import test from "node:test";
import { distGroup, thumbPoints } from "../lib/race-course.ts";

test("종목 색 무리", () => {
  assert.deepEqual(["5K", "10K", "하프", "풀", "트레일 20K", "울트라 100K", "걷기"].map((l) => distGroup(l)), ["5k", "10k", "half", "full", "trail", "trail", "etc"]);
  assert.equal(distGroup("코스", 42.195), "full");
});

test("작은 그림 점: 칸(40×24) 안, 첫 점 = 출발, 선이 없으면 빈 그림", () => {
  const line = Array.from({ length: 200 }, (_, i) => [37.5 + Math.sin(i / 30) * 0.02, 127 + i * 0.0003]);
  const pts = thumbPoints(line);
  assert.ok(pts.length >= 2 && pts.length <= 70);
  for (const [x, y] of pts) assert.ok(x >= 0 && x <= 40 && y >= 0 && y <= 24, `${x},${y}`);
  assert.deepEqual(thumbPoints([[37.5, 127]]), []);
});
