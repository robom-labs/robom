import assert from "node:assert/strict";
import test from "node:test";
import { readSp3 } from "../scripts/build-orbits.mjs";

const at = (h, rows) => `*  2026 12 31 ${h}  0  0.00000000\n${rows.join("\n")}`;
const row = (id, x, y, z, c) => `P${id}${[x, y, z, c].map((v) => v.toFixed(6).padStart(14)).join("")}`;

test("위성 자리표: km를 m로, 시계는 거리로 바꾸고 빠진 때는 비워 둔다", () => {
  const t = readSp3([at(0, [row("G01", 15000.5, -2000, 21000, 10), row("R05", 1, 2, 3, 4)]), at(1, [row("G02", 1000, 2000, 3000, 999999.999999)]), at(2, [row("G01", 15001, -2001, 21001, 11), row("G02", 1000, 2000, 3000, 1)])].join("\n"));
  assert.equal(t.step, 3600);
  assert.deepEqual(Object.keys(t.rows), ["G01", "G02"], "GPS와 갈릴레오만");
  assert.deepEqual(t.rows.G01[0], [15000500, -2000000, 21000000, 2997.92]);
  assert.equal(t.rows.G01[1], null, "그때 없던 위성");
  assert.equal(t.rows.G02[0], null);
  assert.equal(t.rows.G02[1], null, "시계를 모르는 때");
  assert.equal(t.rows.G02[2][0], 1000000);
});
