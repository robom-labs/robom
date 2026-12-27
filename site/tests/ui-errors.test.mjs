// 화면 오류 알림: 정한 것만 만들고, 사람이 쓴 글이나 주소는 넣지 않는다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const { uiErrorOf, watchUiErrors } = await import("../lib/live/ui-errors.ts");
const AT = { screen: "meet", build: "2026-12-27", device: "phone" }, HOME = "https://robom.kr";
const err = (name, message, stack) => Object.assign(new Error(message), { name, stack });

test("우리 파일의 종류, 자리, 화면만. 오류 글과 주소는 빠진다", () => {
  const row = uiErrorOf(err("TypeError", "홍길동 010-1234-5678", "TypeError: 홍길동 010-1234-5678\n    at f (https://robom.kr/m/js/meet.1a2b3c4d5e.js?x=비밀:12:345)\n    at https://robom.kr/?code=abc"), AT, HOME);
  assert.deepEqual(row, { p_kind: "TypeError", p_place: "meet.1a2b3c4d5e.js:12:345", p_screen: "meet", p_build: "2026-12-27", p_device: "phone" });
});

test("사파리의 꼴도 읽고, 남의 파일이나 자리를 모르는 것은 보내지 않는다", () => {
  assert.equal(uiErrorOf(err("RangeError", "", "f@https://robom.kr/m/js/run.abc.js:1:2"), AT, HOME).p_place, "run.abc.js:1:2");
  assert.equal(uiErrorOf(err("Error", "", "Error\n at chrome-extension://abc/x.js:1:2"), AT, HOME), null);
  for (const nothing of [null, undefined, "글", { reason: 1 }]) assert.equal(uiErrorOf(nothing, AT, HOME), null);
});

test("같은 오류는 한 번, 한 번 연 동안 다섯 가지까지", () => {
  const on = {}, sent = [];
  globalThis.window = { addEventListener: (k, f) => { on[k] = f; }, removeEventListener: (k) => { delete on[k]; } };
  globalThis.location = { origin: HOME };
  const stop = watchUiErrors(() => AT, (row) => sent.push(row.p_place));
  for (let i = 0; i < 9; i += 1) for (let twice = 0; twice < 2; twice += 1) on[i % 2 ? "error" : "unhandledrejection"]({ error: err("Error", "", `x@${HOME}/m/js/a.js:${i + 1}:1`), reason: err("Error", "", `x@${HOME}/m/js/a.js:${i + 1}:1`) });
  assert.deepEqual(sent, [1, 2, 3, 4, 5].map((n) => `a.js:${n}:1`));
  stop();
  assert.deepEqual(on, {});
});
