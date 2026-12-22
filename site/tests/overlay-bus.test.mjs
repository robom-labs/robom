// 창 여는 신호(components/shell/overlay-bus.ts): 듣는 쪽이 붙기 전에 누른 것도 사라지지 않음(한 번만 · 오래된 것은 버림).
//   node --experimental-strip-types --test tests/overlay-bus.test.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
globalThis.window = new EventTarget();
const B = await import("../components/shell/overlay-bus.ts");

test("붙기 전에 누르면 붙는 순간 한 번 열림", () => {
  B.openOverlay("region");
  const got = [];
  const off = B.onOverlay((name) => got.push(name));
  assert.deepEqual(got, ["region"]);
  off();
  const again = [];
  B.onOverlay((name) => again.push(name))();
  assert.deepEqual(again, [], "두 번 열리지 않음");
});

test("붙은 뒤에는 바로 한 번", () => {
  const got = [];
  const off = B.onOverlay((name) => got.push(name));
  B.openOverlay("search");
  assert.deepEqual(got, ["search"]);
  off();
});

test("10초 넘게 묵은 것은 버림", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  B.openOverlay("menu");
  t.mock.timers.tick(10_001);
  const got = [];
  B.onOverlay((name) => got.push(name))();
  assert.deepEqual(got, []);
});
