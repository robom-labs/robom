// 모임을 보다가 새로 고치면 화면이 멎던 것(510): 서버 창구가 오기 전에는 묻지도 다시 그리지도 않는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const src = readFileSync(new URL("../ui-src/real-b-meet.js", import.meta.url), "utf8");
const body = /const fresh = (\(\) => \{.+\});/.exec(src)?.[1];

function run(live) {
  let asked = 0, drawn = 0;
  const load = () => { asked += 1; return Promise.resolve(); };
  // 다시 그리면 화면이 fresh 를 또 부른다. 여기서는 100번에서 끊는다.
  const make = new Function("live", "G", "going", "load", "tab", "tick", `const f = ${body}; return f;`);
  const f = make(live, { at: 0 }, null, load, "meet", () => { drawn += 1; if (drawn < 100) f(); });
  f();
  return new Promise((next) => setTimeout(() => next({ asked, drawn }), 20));
}

test("서버 창구가 없으면 묻지 않는다(끝없이 돌지 않는다)", async () => {
  assert.ok(body);
  assert.deepEqual(await run(null), { asked: 0, drawn: 0 });
});

test("서버 창구가 있으면 묻는다", async () => {
  assert.ok((await run({})).asked > 0);
});
