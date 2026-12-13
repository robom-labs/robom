// 묶음 4 서버 저장 스위치 ↔ 꺼짐 e2e(scripts/e2e-page-save-off.mjs)가 서로 맞는지.
// 스위치(lib/live/server-save.ts SERVER_SAVE_ON)를 켜는 날 이 시험이 먼저 실패해서, 켠 사람이 e2e 를 일부러 고치게 해요.
// 묶음 4 의 새 서버 함수(LIVE_RPC sync_* · merge_runs · split_runs · log_run)가 늘면 e2e 의 "요청 0" 목록에도 꼭 들어가야 해요.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const SW = await import("../lib/live/server-save.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");
const e2e = await readFile(new URL("../scripts/e2e-page-save-off.mjs", import.meta.url), "utf8");

test("스위치 값 = 꺼짐 e2e 가 기대하는 값(켜면 e2e 를 일부러 고쳐요)", () => {
  const expected = e2e.match(/const EXPECT_SERVER_SAVE_ON = (true|false);/)?.[1];
  assert.ok(expected, "e2e 에 EXPECT_SERVER_SAVE_ON 줄이 있어요");
  assert.equal(String(SW.SERVER_SAVE_ON), expected, `SERVER_SAVE_ON = ${SW.SERVER_SAVE_ON} 인데 e2e-page-save-off 는 ${expected} 를 봐요`);
  assert.equal(SW.SERVER_SAVE_ON, false, "지금(방침 30일 알림 시행일 전)은 꺼짐");
});

test("묶음 4 새 서버 함수는 모두 e2e 의 요청 0 목록에", () => {
  const names = Object.entries(LIVE_RPC).filter(([key]) => key.startsWith("sync") || ["mergeRuns", "splitRuns", "logRun"].includes(key)).map(([, name]) => name);
  assert.ok(names.length >= 14, `고른 함수 ${names.length}개`);
  const block = e2e.slice(e2e.indexOf("const WATCH_RPC = {"), e2e.indexOf("const WATCH_TABLE"));
  for (const name of names) assert.match(block, new RegExp(`^\\s+${name}: "`, "m"), `${name} 이 WATCH_RPC 에 없어요`);
});
