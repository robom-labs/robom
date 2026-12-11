// ⑱ 톡 서버 창구(lib/live/talk-v2.ts) 단위 시험 — 빌드 없이 .ts 를 바로 불러온다(tests/meet-v2.test.mjs 본뜸).
// ① 부르는 서버 이름 · 인자 이름이 migration 의 함수 정의와 맞는지(저장소 supabase/migrations 를 읽어 봄)
// ② 서버 값(딱지 6 · 말 막기 분 · 천천히 초 · 들어오는 방식 · 알림)이 migration 의 check · in (...) 과 같은지
// ③ 보내기 전 검사(경계값) · 받은 줄 → 화면 모양 · 오류 코드 → 한 줄 ④ 여러 창 무게(펼친 창만 실시간 · 접힌 창 60초 숫자)
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const talk = await import("../lib/live/talk-v2.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");

const MIGRATIONS = fileURLToPath(new URL("../../supabase/migrations/", import.meta.url));
const SQL = readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(MIGRATIONS + f, "utf8")).join("\n");
const TALK_SQL = readFileSync(MIGRATIONS + "20261212100000_v2s_talk_roles.sql", "utf8");

/** migration 에서 public.<fn> 의 마지막 정의의 인자 이름들(기본값 있는 것 표시). */
function sqlParams(fn) {
  const re = new RegExp(`create or replace function public\\.${fn}\\s*\\(`, "gi");
  let last = -1;
  for (const m of SQL.matchAll(re)) last = m.index + m[0].length;
  assert.ok(last > 0, `migration 에 public.${fn} 없음`);
  let depth = 1, i = last;
  for (; i < SQL.length && depth > 0; i += 1) { if (SQL[i] === "(") depth += 1; else if (SQL[i] === ")") depth -= 1; }
  const inside = SQL.slice(last, i - 1).replace(/--[^\n]*/g, "");
  const parts = [];
  let d = 0, cur = "";
  for (const ch of inside) { if (ch === "(") d += 1; if (ch === ")") d -= 1; if (ch === "," && d === 0) { parts.push(cur); cur = ""; } else cur += ch; }
  if (cur.trim()) parts.push(cur);
  return parts.map((p) => { const name = p.trim().split(/\s+/)[0]; return { name, optional: /\bdefault\b/i.test(p) }; });
}

function fakeDb(answers = {}) {
  const calls = [];
  const listens = [];
  return {
    calls, listens,
    async rpc(fn, args = {}) { calls.push({ fn, args }); const a = answers[fn]; return typeof a === "function" ? a(args) : a ?? { data: null, error: null }; },
    async query() { throw new Error("query 를 쓰면 안 됨"); },
    async insert() { throw new Error("insert 를 쓰면 안 됨"); },
    listen(name, spec, onRow) { const entry = { name, spec, onRow, off: false }; listens.push(entry); return () => { entry.off = true; }; },
  };
}
const ROOM = "c-abcdefghijklmnopqrst";
const UUID = "11111111-2222-4333-8444-555555555555";
const UUID2 = "11111111-2222-4333-8444-666666666666";

test("LIVE_RPC '// v2s ⑱ 톡' 블록 = migration 의 public.talk_* 24개(빠짐 · 남는 것 0)", () => {
  const block = Object.entries(LIVE_RPC).filter(([key]) => key.startsWith("talk"));
  const inSql = new Set([...TALK_SQL.matchAll(/create or replace function public\.(talk_[a-z_]+)\s*\(/g)].map((m) => m[1]));
  assert.equal(block.length, 24);
  assert.deepEqual(new Set(block.map(([, fn]) => fn)), inSql);
  const api = readFileSync(fileURLToPath(new URL("../lib/live/api.ts", import.meta.url)), "utf8");
  const start = api.indexOf("// v2s ⑱ 톡");
  assert.ok(start > 0 && api.indexOf("} as const;", start) - api.indexOf("joinRaceRoom") > 0, "블록은 LIVE_RPC 맨 끝(joinRaceRoom 뒤)");
});

test("부르는 함수 이름 · 인자 이름이 migration 정의와 맞음(필수 인자 빠짐 0 · 24개 전부)", async () => {
  const db = fakeDb({
    [LIVE_RPC.talkUnreadCounts]: { data: [], error: null },
    [LIVE_RPC.talkBadges]: { data: [], error: null },
    [LIVE_RPC.talkModLog]: { data: [], error: null },
    [LIVE_RPC.talkFindRooms]: { data: [], error: null },
    [LIVE_RPC.talkJoinRequests]: { data: [], error: null },
  });
  await talk.talkUnreadCounts(db, [ROOM]);
  await talk.talkBadges(db, { roomId: ROOM, userIds: [UUID] });
  await talk.talkRoomInfo(db, ROOM);
  await talk.talkModLog(db, ROOM, { limit: 10, before: "2026-12-11T00:00:00Z" });
  await talk.talkFindRooms(db, { tags: ["beginner"], sido: "서울" });
  await talk.talkJoinRequests(db, ROOM);
  await talk.talkMeetupBoard(db, UUID);
  await talk.talkHideMessage(db, UUID, true, "광고");
  await talk.talkMute(db, ROOM, UUID, 10);
  await talk.talkKick(db, ROOM, UUID, "ad");
  await talk.talkBan(db, ROOM, UUID, "other", "메모");
  await talk.talkSetCoLeader(db, ROOM, UUID, true);
  await talk.talkPinNotice(db, ROOM, UUID);
  await talk.talkSetJoinMode(db, ROOM, "invite");
  await talk.talkJoin(db, ROOM, true, "abcdef123456");
  await talk.talkDecideJoin(db, ROOM, UUID, true);
  await talk.talkSetSlowMode(db, ROOM, 30);
  await talk.talkSetRoomTags(db, ROOM, ["dawn"]);
  await talk.talkSetNotify(db, ROOM, "mention");
  await talk.talkSetMeetupLeader(db, UUID, UUID2, true);
  await talk.talkMeetupCheckin(db, UUID, UUID2, true);
  await talk.talkSetMeetupNotice(db, UUID, "7시 입구");
  await talk.talkAskReview(db, UUID, "다시 봐 주세요");
  await talk.talkAnswerLeaderOffer(db, ROOM, true);
  const used = new Set(db.calls.map((c) => c.fn));
  for (const [key, fn] of Object.entries(LIVE_RPC)) if (key.startsWith("talk")) assert.ok(used.has(fn), `${fn} 을 부름`);
  for (const { fn, args } of db.calls) {
    if (fn === LIVE_RPC.recordConsent) continue;
    const params = sqlParams(fn);
    const names = new Set(params.map((p) => p.name));
    for (const key of Object.keys(args)) assert.ok(names.has(key), `${fn}: 인자 ${key} 가 SQL 에 없음`);
    for (const p of params) if (!p.optional) assert.ok(p.name in args, `${fn}: 필수 인자 ${p.name} 빠짐`);
  }
});

test("서버 값 = migration 과 같음(딱지 6 · 말 막기 분 · 천천히 초 · 들어오는 방식 · 알림 · 내보내기 사유)", () => {
  const inList = (re) => { const m = re.exec(TALK_SQL); assert.ok(m, String(re)); return m[1].split(",").map((x) => x.trim().replace(/'/g, "")); };
  assert.deepEqual(inList(/tags <@ array\[([^\]]+)\]::text\[\]\);/), [...talk.TALK_TAGS]);
  assert.deepEqual(inList(/join_mode in \(([^)]+)\)\);/), [...talk.TALK_JOIN_MODES]);
  assert.deepEqual(inList(/notify_mode in \(([^)]+)\)\);/), [...talk.TALK_NOTIFY_MODES]);
  assert.deepEqual(inList(/p_minutes not in \(([^)]+)\)/).map(Number), [...talk.TALK_MUTE_MINUTES]);
  assert.deepEqual(inList(/p_seconds not in \(([^)]+)\)/).map(Number), [...talk.TALK_SLOW_SECONDS]);
  assert.deepEqual(inList(/slow_mode_sec in \(([^)]+)\)\);/).map(Number), [...talk.TALK_SLOW_SECONDS]);
  assert.deepEqual(inList(/p_reason not in \(([^)]+)\)/), [...talk.TALK_KICK_REASONS]);
  const limits = JSON.parse(/\('talk\.limits', false, '(\{[^']+\})'\)/.exec(TALK_SQL)[1]);
  assert.equal(limits.co_leader, talk.TALK_LIMITS.coLeader);
  assert.equal(limits.co_leader_big, talk.TALK_LIMITS.coLeaderBig);
  assert.equal(limits.big_room, talk.TALK_LIMITS.bigRoom);
  assert.equal(limits.notices, talk.TALK_LIMITS.notices);
  assert.equal(limits.meetup_leaders, talk.TALK_LIMITS.meetupLeaders);
  assert.ok(TALK_SQL.includes(`body = '${talk.HIDDEN_BODY}'`), "가려진 글 본문");
  assert.ok(TALK_SQL.includes("code ~ '^[a-z0-9]{12}$'") && talk.INVITE_CODE.source === "^[a-z0-9]{12}$", "초대 코드 꼴");
  // 오류 코드: talk 마이그레이션이 던지는 코드는 모두 한 줄이 있음
  const thrown = new Set([...TALK_SQL.matchAll(/fail\('([A-Z_]+)'/g)].map((m) => m[1]));
  const { ERROR_TEXT } = { ERROR_TEXT: talk.TALK_ERROR_TEXT };
  for (const code of thrown) assert.ok(code in ERROR_TEXT || ["RULES_REQUIRED", "ROOM_NOT_FOUND", "ROOM_CLOSED", "MEET_AGE_REQUIRED", "SANCTIONED", "LIMIT_CHAT_ROOMS", "NOT_HOST", "MEETUP_NOT_ACTIVE", "ATTENDANCE_TOO_EARLY", "ATTENDANCE_TOO_LATE", "KICK_REASON_REQUIRED"].includes(code), `${code} 한 줄 없음`);
});

test("보내기 전 검사 — 경계값에서 서버를 부르지 않음", async () => {
  const db = fakeDb();
  assert.equal((await talk.talkMute(db, ROOM, UUID, 5)).error.code, "INVALID_INPUT");
  assert.equal((await talk.talkMute(db, ROOM, UUID, 30)).error.code, "INVALID_INPUT");
  assert.equal((await talk.talkSetSlowMode(db, ROOM, 7)).error.code, "INVALID_INPUT");
  assert.equal((await talk.talkSetRoomTags(db, ROOM, ["kids"])).error.code, "TALK_TAG_UNKNOWN");
  assert.equal((await talk.talkFindRooms(db, { tags: ["x"] })).error.code, "TALK_TAG_UNKNOWN");
  assert.equal((await talk.talkKick(db, ROOM, UUID, "spam")).error.code, "KICK_REASON_REQUIRED");
  assert.equal((await talk.talkBan(db, "BAD ROOM", UUID, "ad")).error.code, "NOT_ROOM_MEMBER");
  assert.equal((await talk.talkHideMessage(db, "not-uuid")).error.code, "MESSAGE_NOT_FOUND");
  assert.equal((await talk.talkJoin(db, ROOM, false)).error.code, "RULES_REQUIRED");
  assert.equal((await talk.talkJoin(db, ROOM, true, "SHORT")).error.code, "INVITE_CODE_WRONG");
  assert.equal((await talk.talkSetMeetupNotice(db, UUID, "가".repeat(201))).error.code, "INVALID_INPUT");
  assert.equal((await talk.talkAskReview(db, UUID, "x")).error.code, "INVALID_INPUT");
  assert.equal((await talk.talkAskReview(db, UUID, "가".repeat(501))).error.code, "INVALID_INPUT");
  assert.equal((await talk.talkBadges(db, {})).error.code, "INVALID_INPUT");
  assert.equal(db.calls.length, 0, "서버를 부르지 않음");
  // 안쪽 끝은 통과
  for (const m of talk.TALK_MUTE_MINUTES) assert.equal((await talk.talkMute(db, ROOM, UUID, m)).ok, true);
  for (const s of talk.TALK_SLOW_SECONDS) assert.equal((await talk.talkSetSlowMode(db, ROOM, s)).ok, true);
  assert.equal((await talk.talkSetMeetupNotice(db, UUID, "가".repeat(200))).ok, true);
  assert.equal((await talk.talkAskReview(db, UUID, "가".repeat(500))).ok, true);
  assert.deepEqual(db.calls.find((c) => c.fn === LIVE_RPC.talkMute && c.args.p_minutes === 1440).args, { p_room_id: ROOM, p_user: UUID, p_minutes: 1440, p_reason: null });
});

test("받은 줄 → 화면 모양(숫자 · 왕관 · 창 머리 · 관리 기록)", async () => {
  const db = fakeDb({
    [LIVE_RPC.talkUnreadCounts]: { data: [{ room_id: ROOM, unread: 120, mentioned: true, last_at: "2026-12-11T00:00:00Z", notify_mode: "mention", status: "open" }], error: null },
    [LIVE_RPC.talkBadges]: { data: [{ user_id: UUID, role: "leader", badge: "gold", flag: false }, { user_id: UUID2, role: "member", badge: null, flag: true }], error: null },
    [LIVE_RPC.talkRoomInfo]: { data: { room_id: ROOM, my_role: "co_leader", join_mode: "approval", invite_code: null, slow_mode_sec: 30, tags: ["slow", "x"], notices: [{ id: UUID, body: "공지", sender_id: UUID2, created_at: "2026-12-11T00:00:00Z" }], my_notify: "all", my_muted_until: null, co_leader_count: 2, co_leader_limit: 3, pending_joins: 1, leader_offer: null }, error: null },
    [LIVE_RPC.talkModLog]: { data: [{ id: UUID, source: "talk", action: "hide", actor_id: UUID2, actor_nickname: "B", target_id: UUID, target_nickname: "C", reason: "광고", note: null, message_id: UUID, created_at: "2026-12-11T00:00:00Z" }], error: null },
  });
  const counts = (await talk.talkUnreadCounts(db, [ROOM, ROOM, "BAD"])).data;
  assert.deepEqual(db.calls[0].args, { p_room_ids: [ROOM] }, "겹침 · 틀린 id 빼고 한 번에");
  assert.deepEqual(counts, [{ roomId: ROOM, unread: 99, mentioned: true, lastAt: "2026-12-11T00:00:00Z", notifyMode: "mention", status: "open" }]);
  assert.equal(talk.countLabel(counts[0]), "99+");
  assert.equal(talk.countLabel({ unread: 3, notifyMode: "mention", mentioned: false }), "");
  assert.equal(talk.countLabel({ unread: 3, notifyMode: "all", mentioned: false }), "3");
  assert.equal(talk.countLabel({ unread: 0, notifyMode: "off", mentioned: true }), "@");
  assert.deepEqual((await talk.talkUnreadCounts(db, [])).data, [], "빈 목록이면 부르지 않음");
  const badges = (await talk.talkBadges(db, { roomId: ROOM })).data;
  assert.deepEqual(badges.get(UUID), { role: "leader", crown: "gold", flag: false });
  assert.deepEqual(badges.get(UUID2), { role: "member", crown: null, flag: true });
  assert.deepEqual([undefined, badges.get(UUID2), badges.get(UUID)].map(talk.badgeOrder), [3, 2, 0]);
  const info = (await talk.talkRoomInfo(db, ROOM)).data;
  assert.equal(info.joinMode, "approval");
  assert.deepEqual(info.tags, ["slow"], "모르는 딱지는 버림");
  assert.equal(info.notices[0].senderId, UUID2);
  assert.equal(info.pendingJoins, 1);
  assert.equal(info.leaderOffer, null);
  const log = (await talk.talkModLog(db, ROOM)).data;
  assert.equal(log[0].source, "talk");
  assert.equal(log[0].messageId, UUID);
  assert.equal(talk.isHidden({ hidden_at: "2026-12-11T00:00:00Z" }), true);
  assert.equal(talk.isHidden({ hidden_at: null }), false);
  assert.equal(talk.mentions("안녕 @시험러너C", "시험러너C"), true);
  assert.equal(talk.mentions("안녕 시험러너C", "시험러너C"), false);
  assert.ok(talk.TALK_MESSAGE_COLUMNS.split(",").includes("hidden_at"));
});

test("오류 코드 → 한 줄 · 서버에 함수가 아직 없으면 NOT_READY", async () => {
  const db = fakeDb({
    [LIVE_RPC.talkSetSlowMode]: { data: null, error: { message: "ROOM_LEADER_REQUIRED", code: "P0001", hint: "방장 권한 필요" } },
    [LIVE_RPC.talkPinNotice]: { data: null, error: { message: "NOTICE_LIMIT", code: "P0001", hint: "공지 3개까지" } },
    [LIVE_RPC.talkMute]: { data: null, error: { message: "Could not find the function public.talk_mute", code: "PGRST202" } },
    [LIVE_RPC.talkJoin]: { data: null, error: { message: "ROOM_JOIN_APPROVAL", code: "P0001", hint: "승인 뒤 입장" } },
  });
  assert.deepEqual((await talk.talkSetSlowMode(db, ROOM, 30)).error.text, "방장만");
  assert.equal((await talk.talkPinNotice(db, ROOM, UUID)).error.text, "공지 3개까지");
  assert.equal((await talk.talkMute(db, ROOM, UUID, 10)).error.code, "NOT_READY");
  assert.equal((await talk.talkJoin(db, ROOM, true)).error.text, "승인 뒤 입장");
});

test("여러 창 무게: 펼친 창만 실시간 · 접힌 창은 보일 때 60초마다 숫자 1번", async () => {
  assert.equal(talk.talkDeviceFor(1440), "pc");
  assert.equal(talk.talkDeviceFor(1680), "pcWide");
  assert.equal(talk.talkDeviceFor(1180), "tabletLandscape");
  assert.equal(talk.talkDeviceFor(820), "tabletPortrait");
  assert.equal(talk.talkDeviceFor(390), "phone");
  assert.deepEqual(talk.talkLoad("pc", 5), { sockets: 1, channels: 6, countCallsPerMin: 1 });
  assert.deepEqual(talk.talkLoad("pcWide", 5), { sockets: 1, channels: 8, countCallsPerMin: 1 });
  assert.deepEqual(talk.talkLoad("tabletPortrait", 2), { sockets: 1, channels: 4, countCallsPerMin: 0 });
  assert.deepEqual(talk.talkLoad("phone", 6), { sockets: 1, channels: 2, countCallsPerMin: 1 });
  assert.deepEqual(talk.talkLoad("phone", 0), { sockets: 0, channels: 0, countCallsPerMin: 0 });
  for (const [device, lim] of Object.entries(talk.TALK_WINDOW_LIMITS)) assert.ok(lim.open <= lim.total && lim.open * 2 <= 100, `${device}: 채널 100 안`);
  // 펼친 창 하나 = 그 방 INSERT + UPDATE 두 줄, 끊으면 둘 다
  const db = fakeDb({ [LIVE_RPC.talkUnreadCounts]: { data: [{ room_id: ROOM, unread: 1 }], error: null } });
  const got = [];
  const off = talk.subscribeTalkRoom(db, ROOM, (row) => got.push(["i", row.id]), (row) => got.push(["u", row.id]));
  assert.deepEqual(db.listens.map((l) => [l.spec.event, l.spec.filter]), [["INSERT", `room_id=eq.${ROOM}`], ["UPDATE", `room_id=eq.${ROOM}`]]);
  db.listens[0].onRow({ room_id: ROOM, id: "a" }); db.listens[0].onRow({ room_id: "other", id: "b" }); db.listens[1].onRow({ room_id: ROOM, id: "c" });
  assert.deepEqual(got, [["i", "a"], ["u", "c"]]);
  off();
  assert.ok(db.listens.every((l) => l.off));
  // 접힌 창: 숨기면 멈춤 · 보이면 바로 1번 + 60초마다
  const listeners = new Set();
  const doc = { visibilityState: "visible", addEventListener: (_t, fn) => listeners.add(fn), removeEventListener: (_t, fn) => listeners.delete(fn) };
  let tick = null; let cleared = 0;
  const timers = { setInterval: (fn, ms) => { assert.equal(ms, 60_000); tick = fn; return 1; }, clearInterval: () => { cleared += 1; tick = null; } };
  const seen = [];
  const stop = talk.pollTalkCounts(doc, db, () => [ROOM], (c) => seen.push(c), talk.TALK_POLL_MS, timers);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(db.calls.filter((c) => c.fn === LIVE_RPC.talkUnreadCounts).length, 1, "보이면 바로 1번");
  tick(); await new Promise((r) => setTimeout(r, 0));
  assert.equal(db.calls.filter((c) => c.fn === LIVE_RPC.talkUnreadCounts).length, 2, "60초 뒤 1번");
  doc.visibilityState = "hidden"; for (const fn of listeners) fn();
  assert.equal(cleared, 1, "숨기면 멈춤");
  stop();
  assert.equal(seen.length, 2);
  const none = fakeDb();
  const stop2 = talk.pollTalkCounts({ ...doc, visibilityState: "visible" }, none, () => [], () => {}, talk.TALK_POLL_MS, timers);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(none.calls.length, 0, "접힌 창이 없으면 부르지 않음");
  stop2();
});
