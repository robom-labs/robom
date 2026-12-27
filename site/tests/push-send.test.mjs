// 폰 알림 일꾼: 표가 맞을 때만, 보낸 것과 없어진 기기를 나눠 알리고, 응답에 토큰이 없다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const { messageOf, resultOf, work } = await import("../../supabase/functions/push-send/work.ts");
const CAP = "a".repeat(64);
const row = (id) => ({ id, token: `t${id}`, title: "망원 새벽방", body: "새 톡이 있어요", url: "/m/#room=c-1", topic: "talk" });
const fake = (pages, claim = true) => {
  const calls = [];
  return { calls, rpc: async (name, args) => { calls.push([name, args]); return { data: name === "push_claim" ? claim : name === "push_take" ? pages.shift() ?? [] : null, error: null }; } };
};

test("표가 없거나 틀리면 아무것도 안 보낸다", async () => {
  const db = fake([[row(1)]], false);
  assert.equal((await work(db, async () => "ok", "x")).status, 401);
  assert.equal(db.calls.length, 0);
  assert.equal((await work(db, async () => "ok", CAP)).status, 401);
  assert.deepEqual(db.calls.map(([name]) => name), ["push_claim"]);
});

test("보냄, 앱을 지운 기기, 다시 할 것을 나눈다", async () => {
  const db = fake([[1, 2, 3, 4].map(row)]);
  const how = { 1: "ok", 2: "gone", 3: "retry", 4: "bad" };
  const got = await work(db, async (item) => { if (item.id === 3) throw new Error("network"); return how[item.id]; }, CAP);
  assert.deepEqual(got, { status: 200, sent: 1, gone: 1, left: 2 });
  assert.deepEqual(db.calls.at(-1), ["push_done", { p_sent: [1, 4], p_gone: [2] }]);
  assert.ok(!JSON.stringify(got).includes("t1"));
});

test("FCM 꼴과 답 읽기. 알림 통로 이름은 앱과 같다", () => {
  const { message } = messageOf(row(1));
  assert.deepEqual([message.token, message.data.url, message.android.notification.channel_id, message.android.notification.tag], ["t1", "/m/#room=c-1", "talk", "/m/#room=c-1"]);
  assert.deepEqual([resultOf(200, ""), resultOf(404, "UNREGISTERED"), resultOf(400, "INVALID_ARGUMENT"), resultOf(429, ""), resultOf(503, "")], ["ok", "gone", "bad", "retry", "retry"]);
});

test("일꾼이 부르는 이름이 migration 에 있고 비밀 값은 저장소에 없다", () => {
  const sql = readFileSync(new URL("../../supabase/migrations/20261227094000_v2s_talk_push.sql", import.meta.url), "utf8"), index = readFileSync(new URL("../../supabase/functions/push-send/index.ts", import.meta.url), "utf8");
  for (const name of ["push_claim", "push_take", "push_done"]) assert.ok(sql.includes(`function public.${name}(`), name);
  assert.ok(!/BEGIN PRIVATE KEY|AIza|@.*gserviceaccount/.test(index + sql));
});
