// 톡과 정모 더하기: 문이 닫혀 있는지, 화면 꼴로 바꾸는 셈, 서버 이름과 값이 migration 과 같은지.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const { extraRow, meetPatch } = await import("../ui-src/meet-shape.js");
const more = await import("../lib/live/talk-more.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");
const { NEW_UI_MORE_ON } = await import("../lib/site.ts");
const sql = readFileSync(new URL("../../supabase/migrations/20261227090000_v2s_talk_more.sql", import.meta.url), "utf8");
const who = (id) => (id === "u1" ? "me" : 0.5);

test("문은 닫힌 채: 화면 스위치와 서버 스위치 일곱", () => {
  assert.equal(NEW_UI_MORE_ON, false);
  for (const key of Object.values(more.MORE_FLAGS)) assert.match(sql, new RegExp(`\\('${key.replace(".", "\\.")}', false,`));
});

test("서버 함수 이름과 사진 크기는 migration 과 같다", () => {
  for (const key of ["messageExtras", "sendReply", "sendPoll", "votePoll", "sendPlace", "sendPhoto", "editMeetup", "setSeatAlert", "mySeatAlerts", "setFriend", "myFriends"]) assert.ok(sql.includes(`create or replace function public.${LIVE_RPC[key]}(`), key);
  assert.ok(sql.includes(`'${more.PHOTO.bucket}', false, ${more.PHOTO.maxBytes}`));
});

test("투표: 화면이 내 것을 더하므로 뺀 수를 주고, 글 번호를 지킨다", () => {
  const x = Object.assign(["me", "투표: 언제", "오전 7:00"], { mid: "m1" });
  const v = extraRow(x, { poll: { q: "언제", o: ["토", "일"], n: [2, 1], people: 3, me: [1], multi: false, closed: false } }, who);
  assert.deepEqual([v[0], v[1].o, v[1].my, v[1].me, v.mid], ["vote", [["토", 1], ["일", 1]], 0, 1, "m1"]);
});

test("답장, 장소, 사진, 가린 사진", () => {
  assert.deepEqual(extraRow([0.5, "네", ""], { reply: { id: "a", user_id: "u1", body: "7시?" } }, who)[4], ["me", "7시?"]);
  assert.deepEqual(extraRow([0.5, "네", ""], { reply: { body: "지워진 말" } }, who)[4], ["", "지워진 말"]);
  assert.deepEqual(extraRow([0.5, "위치: 공원", ""], { place: { lat: 37.5, lon: 127, label: "공원" } }, who)[3], { at: [37.5, 127], n: "공원" });
  assert.equal(extraRow([0.5, "사진", ""], { photo: { path: "p" } }, who, "https://x/y")[3].im, "https://x/y");
  assert.equal(extraRow([0.5, "사진", ""], { photo: { path: "p" } }, who)[3], undefined);
  assert.equal(extraRow([0.5, "사진", ""], { photo: { held: true } }, who)[1], "신고를 받아 가린 사진");
  assert.equal(extraRow([0.5, "사진", ""], { photo: { gone: true } }, who)[1], "90일이 지나 지운 사진");
  const plain = [0.5, "안녕", ""];
  assert.equal(extraRow(plain, undefined, who), plain);
});

test("정모 고치기: 바뀐 칸만 보낸다", () => {
  const was = { title: "아침", startsAt: "2027-01-02T07:00:00+09:00", km: 10, paces: ["6:00"], max: 10, at: [37.5, 127], place: "공원", hint: "" };
  assert.deepEqual(meetPatch(was, { ...was }), {});
  assert.deepEqual(meetPatch(was, { ...was, km: 7.5, max: 12 }), { distance_m: 7500, capacity: 12 });
  assert.deepEqual(meetPatch(was, { ...was, hint: "정문" }), { pin: { lat: 37.5, lon: 127, label: "공원", hint: "정문" } });
});

test("사진: 서버에 없거나 너무 크면 올리지 않고, 되면 내 자리(회원/방)에 올린다", async () => {
  const calls = [], big = { type: "image/jpeg", size: more.PHOTO.maxBytes + 1 };
  const db = { rpc: async (fn, args) => { calls.push([fn, args]); return { data: { id: "m9" }, error: null }; }, upload: async (bucket, path) => { calls.push([bucket, path]); return { data: null, error: null }; } };
  assert.equal((await more.sendPhoto(db, "u1", "c-room", { file: big, w: 1, h: 1 })).ok, false);
  assert.equal(calls.length, 0);
  const sent = await more.sendPhoto(db, "u1", "c-room", { file: { type: "image/jpeg", size: 1000 }, w: 900, h: 1200 });
  assert.deepEqual([sent.ok, sent.data], [true, "m9"]);
  assert.match(calls[0][1], /^u1\/c-room\/[0-9a-f-]{36}\.jpg$/);
  assert.equal(calls[1][1].p_object_path, calls[0][1]);
});

test("실시간이 안 되면 15초마다 읽고, 이어지면 놓친 말을 한 번 읽고 그친다", async () => {
  const { talkFallback } = await import("../lib/live/talk-v2.ts");
  let runs = 0, tick = null;
  const slow = talkFallback(() => { runs += 1; }, 15_000, { setInterval: (fn) => { tick = fn; return 1; }, clearInterval: () => { tick = null; } });
  tick();
  assert.equal(runs, 1, "답이 없어도 읽음");
  slow.status("SUBSCRIBED");
  assert.deepEqual([runs, tick], [2, null]);
  slow.status("SUBSCRIBED");
  assert.equal(runs, 2);
  slow.status("CHANNEL_ERROR");
  assert.ok(tick, "한도가 차거나 끊기면 다시 읽음");
  slow.stop();
  slow.status("CLOSED");
  assert.equal(tick, null, "방을 닫으면 끝");
});
