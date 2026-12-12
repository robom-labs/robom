// 8 모임·톡방 서버 창구(lib/live/meet-v2.ts) 단위 시험 — 빌드 없이 .ts 를 바로 불러온다.
// ① 부르는 서버 이름 · 인자 이름이 migration 의 함수 정의와 맞는지(저장소 supabase/migrations 를 읽어 봄)
// ② 보내기 전 검사가 서버 범위 · 오류 코드 · 한 줄과 같은지(경계값) ③ 받은 줄 → 화면 모양 ④ 보이는 동안만 받기.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const v2 = await import("../lib/live/meet-v2.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");

const MIGRATIONS = fileURLToPath(new URL("../../supabase/migrations/", import.meta.url));
const SQL = readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(MIGRATIONS + f, "utf8")).join("\n");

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

/** 가짜 서버 창구. answers[fn] = { data, error } 또는 (args) => …  */
function fakeDb(answers = {}) {
  const calls = [];
  return {
    calls,
    async rpc(fn, args = {}) { calls.push({ fn, args }); const a = answers[fn]; return typeof a === "function" ? a(args) : a ?? { data: null, error: null }; },
    async query() { throw new Error("query 를 쓰면 안 됨"); },
    async insert() { throw new Error("insert 를 쓰면 안 됨"); },
    listen() { return () => {}; },
  };
}
const NOW = new Date("2026-12-11T00:00:00Z"); // KST 09:00
const kst = (days, hhmm) => { const [h, m] = hhmm.split(":").map(Number); return new Date(Date.UTC(2026, 11, 11 + days, h - 9, m)).toISOString(); };
const base = () => ({ pin: { lat: 37.5501, lon: 126.9101, label: "망원 유수지 입구" }, regionCode: "서울 마포구", startsAt: kst(3, "07:00"), title: "망원 새벽", capacity: 12 });
const UUID = "11111111-2222-4333-8444-555555555555";

test("부르는 함수 이름 · 인자 이름이 migration 정의와 맞음(필수 인자 빠짐 0)", async () => {
  const db = fakeDb({
    [LIVE_RPC.createMeetupAt]: { data: { meetup_id: UUID, status: "recruiting" }, error: null },
    [LIVE_RPC.roomGroups]: { data: [], error: null },
    [LIVE_RPC.listMeetupsIn]: { data: [], error: null },
    [LIVE_RPC.meetupCountsIn]: { data: [], error: null },
    [LIVE_RPC.listFeed]: { data: [], error: null },
    [LIVE_RPC.listFeedComments]: { data: [], error: null },
  });
  await v2.createMeetupAt(db, base(), NOW);
  await v2.listRoomGroups(db, "서울 마포구");
  await v2.listMeetupsIn(db, ["서울 마포구", "서울 서대문구"], { from: "2026-12-11T00:00:00Z", limit: 50 });
  await v2.createMeetupAt(db, { ...base(), pin: { ...base().pin, hint: "편의점 앞" } }, NOW);
  await v2.meetupCountsIn(db, ["서울 구로구"], { from: "2026-12-11", days: 7 });
  await v2.meetupCountsIn(db, ["서울 구로구"]);
  await v2.joinDongRoom(db, "서울 마포구", true);
  await v2.joinRaceRoom(db, "seoul-marathon-2027", true);
  await v2.listFeed(db, { scope: "region", region: "서울", cursor: { before: "2026-12-11T00:00:00Z", beforeId: UUID }, limit: 10 });
  await v2.createFeedPost(db, { body: "한강 9km", topic: "러닝일상", region: "서울" });
  await v2.cheerPost(db, UUID, false);
  await v2.addFeedComment(db, UUID, "같이 뛰어요");
  await v2.listFeedComments(db, UUID, { after: "2026-12-11T00:00:00Z" });
  await v2.deleteFeedPost(db, UUID);
  await v2.deleteFeedComment(db, UUID);
  const used = new Set(db.calls.map((c) => c.fn));
  for (const fn of ["create_meetup_at", "list_meetups_in", "meetup_counts_in", "list_room_groups", "join_dong_room", "join_race_room", "list_feed", "create_feed_post", "cheer_post", "add_feed_comment", "list_feed_comments", "delete_feed_post", "delete_feed_comment"]) {
    assert.ok(used.has(fn), `${fn} 을 부름`);
  }
  for (const { fn, args } of db.calls) {
    if (fn === LIVE_RPC.recordConsent) continue; // 옛 앱 함수(api.ts joinRoom 과 같은 길)
    const params = sqlParams(fn);
    const names = new Set(params.map((p) => p.name));
    for (const key of Object.keys(args)) assert.ok(names.has(key), `${fn}: 인자 ${key} 가 SQL 에 없음`);
    for (const p of params) if (!p.optional) assert.ok(p.name in args, `${fn}: 필수 인자 ${p.name} 빠짐`);
  }
});

test("규칙 동의 없으면 동네 · 대회 방을 부르지 않음 · 동의하면 소통 규칙 동의를 먼저 남김", async () => {
  const db = fakeDb();
  assert.deepEqual(await v2.joinDongRoom(db, "서울 마포구", false), { ok: false, error: { code: "RULES_REQUIRED", text: "규칙 3줄 동의 필요" } });
  assert.equal((await v2.joinRaceRoom(db, "x", false)).error.code, "RULES_REQUIRED");
  assert.equal(db.calls.length, 0);
  const ok = fakeDb({ [LIVE_RPC.joinDongRoom]: { data: { room_id: "d-abcdefghijklmnopqrst", status: "paused", member_count: 1, already: false }, error: null } });
  const joined = await v2.joinDongRoom(ok, "서울 마포구", true);
  assert.deepEqual(joined, { ok: true, data: { roomId: "d-abcdefghijklmnopqrst", status: "paused", memberCount: 1, already: false } });
  assert.deepEqual(ok.calls.map((c) => c.fn), [LIVE_RPC.recordConsent, LIVE_RPC.joinDongRoom]);
});

test("정모 열기 보내기 전 검사 = 서버 경계값(안쪽 끝은 통과 · 바깥 한 칸은 같은 코드)", () => {
  const P = (patch) => v2.meetupV2Problem({ ...base(), ...patch }, NOW);
  assert.equal(P({}), null);
  // 장소: 핀 · 정모 장소 중 하나만
  assert.equal(P({ pin: null }).code, "MEETUP_PLACE_REQUIRED");
  assert.equal(P({ placeId: UUID }).code, "MEETUP_PLACE_REQUIRED");
  assert.equal(P({ pin: null, placeId: UUID }), null);
  assert.equal(P({ pin: null, placeId: "not-a-uuid" }).code, "MEETUP_PLACE_NOT_PUBLIC");
  // 핀: 국내 · 이름 2~40자
  for (const pin of [{ lat: 32.99, lon: 127, label: "제주 남쪽" }, { lat: 37, lon: 132.01, label: "독도 너머" }, { lat: Number.NaN, lon: 127, label: "숫자 아님" }]) assert.equal(P({ pin }).code, "PIN_OUT_OF_AREA");
  assert.equal(P({ pin: { lat: 33, lon: 124, label: "끝점" } }), null);
  assert.equal(P({ pin: { lat: 37.5, lon: 127, label: " 공 " } }).code, "PIN_LABEL");
  assert.equal(P({ pin: { lat: 37.5, lon: 127, label: "가".repeat(41) } }).code, "PIN_LABEL");
  // 인원 2~100 · 최소 2~10 · 최소 ≤ 최대
  assert.equal(P({ capacity: 1 }).code, "MEETUP_CAPACITY");
  assert.equal(P({ capacity: 101 }).code, "MEETUP_CAPACITY");
  assert.equal(P({ capacity: 2.5 }).code, "MEETUP_CAPACITY");
  assert.equal(P({ capacity: 2 }), null);
  assert.equal(P({ capacity: 100, minMembers: 10 }), null);
  assert.equal(P({ minMembers: 1 }).code, "MEETUP_MIN_MEMBERS");
  assert.equal(P({ minMembers: 11, capacity: 30 }).code, "MEETUP_MIN_MEMBERS");
  assert.equal(P({ capacity: 3, minMembers: 4 }).code, "MEETUP_MIN_MEMBERS");
  assert.equal(P({ capacity: 2, minMembers: null }), null, "최소 기본 2");
  // 거리 0.5~100km
  assert.equal(P({ distanceM: 499 }).code, "MEETUP_DISTANCE");
  assert.equal(P({ distanceM: 100_001 }).code, "MEETUP_DISTANCE");
  assert.equal(P({ distanceM: 500 }), null);
  assert.equal(P({ distanceM: 100_000 }), null);
  // 페이스 2:30~12:59 · 걷뛰 · 6조까지 · 겹침 없음
  assert.equal(P({ paceGroups: ["2:30", "12:59", "walkrun"] }), null);
  for (const bad of [["2:29"], ["13:00"], ["5:60"], ["05:30"], ["5:30", "5:30"], [], ["3:00", "4:00", "5:00", "6:00", "7:00", "8:00", "9:00"]]) {
    assert.equal(P({ paceGroups: bad })?.code, "MEETUP_PACE", JSON.stringify(bad));
  }
  // 제목 2~40 · 시각(옛 규칙 그대로: 3시간 뒤~2주 · 05:00~22:00)
  assert.equal(P({ title: "가" }).code, "INVALID_INPUT");
  assert.equal(P({ title: "가".repeat(41) }).text, "제목 2~40자");
  assert.equal(P({ startsAt: kst(0, "11:00") }).text, "출발 3시간 전까지 열기");
  assert.equal(P({ startsAt: kst(3, "04:45") }).text, "모이는 시각 05:00~22:00");
  assert.equal(P({ startsAt: kst(15, "07:00") }).text, "2주 안 날짜만");
  // 한 줄은 서버 hint 와 같은 글(migration 에 그대로 있음)
  for (const [code, text] of Object.entries(v2.MEETUP_V2_TEXT)) {
    if (code === "TITLE") assert.ok(SQL.includes(`'${text}'`), text);
    else assert.ok(SQL.includes(`fail('${code}', '${text}')`), `${code} ${text}`);
  }
});

test("정모 열기: 서버가 아는 칸만 · 빈 값 빼고 · 걸리면 서버를 부르지 않음 · 돌려받은 값", async () => {
  assert.deepEqual(v2.meetupV2Payload({ ...base(), pin: { lat: 37.55, lon: 126.91, label: "  망원   유수지 " }, paceGroups: ["5:30"], distanceM: null, minMembers: 3, withRoom: true, description: "" }), {
    starts_at: base().startsAt, title: "망원 새벽", capacity: 12, pin: { lat: 37.55, lon: 126.91, label: "망원 유수지" }, region_code: "서울 마포구", pace_groups: ["5:30"], min_members: 3, with_room: true,
  });
  const known = new Set(["place_id", "pin", "region_code", "starts_at", "title", "description", "beginner_welcome", "room_id", "pace_groups", "distance_m", "capacity", "min_members", "with_room"]);
  const full = v2.meetupV2Payload({ ...base(), placeId: UUID, description: "초보 환영", beginnerWelcome: true, roomId: "crew-room", paceGroups: ["5:30"], distanceM: 8000, minMembers: 2, withRoom: false });
  for (const key of Object.keys(full)) assert.ok(known.has(key), key);
  for (const key of known) assert.ok(SQL.includes(`'${key}'`), `create_meetup_at 이 ${key} 를 앎`);

  const blocked = fakeDb();
  assert.equal((await v2.createMeetupAt(blocked, { ...base(), capacity: 1 }, NOW)).error.code, "MEETUP_CAPACITY");
  assert.equal(blocked.calls.length, 0);

  const db = fakeDb({ [LIVE_RPC.createMeetupAt]: { data: { meetup_id: UUID, status: "recruiting", masked: false, mask_kinds: [], meet_place_id: UUID, region_code: "서울 마포구", room_id: "m-abcdefghijklmnopqrst", pin: { lat: 37.5501, lon: 126.9101, label: "망원 유수지 입구" } }, error: null } });
  assert.deepEqual(await v2.createMeetupAt(db, { ...base(), withRoom: true }, NOW), { ok: true, data: {
    meetupId: UUID, status: "recruiting", masked: false, maskKinds: [], meetPlaceId: UUID, regionCode: "서울 마포구", roomId: "m-abcdefghijklmnopqrst", pin: { lat: 37.5501, lon: 126.9101, label: "망원 유수지 입구" },
  } });
  // 서버 오류 → 코드 + 서버 한 줄
  const err = fakeDb({ [LIVE_RPC.createMeetupAt]: { data: null, error: { message: "PIN_LABEL_PRIVATE", hint: "공공장소 이름만(연락처·집 주소 X)", code: "P0001" } } });
  assert.deepEqual((await v2.createMeetupAt(err, base(), NOW)).error, { code: "PIN_LABEL_PRIVATE", text: "공공장소 이름만(연락처·집 주소 X)", hint: "공공장소 이름만(연락처·집 주소 X)", raw: "PIN_LABEL_PRIVATE" });
});

test("페이스 조: 초 · 정렬(빠른 조 → 느린 조 · 걷뛰 맨 뒤)", () => {
  assert.equal(v2.paceSeconds("5:30"), 330);
  assert.equal(v2.paceSeconds("12:59"), 779);
  assert.equal(v2.paceSeconds("13:00"), null);
  assert.deepEqual(v2.sortPaceGroups(["walkrun", "7:00", "4:30", "10:15"]), ["4:30", "7:00", "10:15", "walkrun"]);
});

test("톡방 4묶음: 줄 → 묶음 · 안 들어간 방은 글 내용 없음 · 안 읽은 수 합은 방마다 한 번", async () => {
  const row = (grp, room_id, extra = {}) => ({ grp, room_id, title: room_id ?? "서울 마포구 러너", room_type: "crew", status: "open", member_count: 3, joined: false, unread: null, last_body: null, last_sender: null, last_at: null, region_code: null, sido: "서울", meetup_id: null, meetup_starts_at: null, race_id: null, race_date: null, closes_at: null, sort_at: null, ...extra });
  const rows = [
    row("dong", null, { room_type: "dong", status: "paused", member_count: 0, region_code: "서울 마포구" }),
    row("meetup_race", "m-abcdefghijklmnopqrst", { room_type: "meetup", joined: true, unread: 2, last_body: "늦어요", last_sender: "피리", last_at: "2026-12-11T00:10:00Z", meetup_id: UUID }),
    row("mine", "m-abcdefghijklmnopqrst", { room_type: "meetup", joined: true, unread: 2, last_body: "늦어요", last_sender: "피리", last_at: "2026-12-11T00:10:00Z" }),
    row("mine", "daily", { room_type: "topic", joined: true, unread: 5, last_body: "안녕", last_at: "2026-12-11T00:00:00Z" }),
    row("topic", "shoes", { room_type: "topic", joined: false, unread: 7, last_body: "새면 안 됨", last_at: "2026-12-11T00:00:00Z" }),
    row("race", "x"),                    // 모르는 묶음은 버림
    row("meetup_race", "r-abcdefghijklmnopqrst", { room_type: "race", race_id: "seoul-2027", race_date: "2027-03-15", closes_at: "2027-03-29T00:00:00+09:00" }),
  ];
  const db = fakeDb({ [LIVE_RPC.roomGroups]: { data: rows, error: null } });
  const res = await v2.listRoomGroups(db);
  assert.equal(res.ok, true);
  assert.deepEqual(db.calls[0], { fn: "list_room_groups", args: { p_region_code: null } });
  const g = res.data;
  assert.deepEqual(Object.keys(g), ["mine", "dong", "meetup_race", "topic"]);
  assert.deepEqual(g.mine.map((l) => l.roomId), ["m-abcdefghijklmnopqrst", "daily"], "서버 순서 그대로");
  assert.equal(g.dong[0].roomId, null, "아직 없는 동네 방");
  assert.deepEqual(g.mine[0].last, { body: "늦어요", sender: "피리", at: "2026-12-11T00:10:00Z" });
  assert.equal(g.topic[0].last, null, "안 들어간 방은 서버가 줘도 글 안 씀");
  assert.equal(g.topic[0].unread, null);
  assert.equal(g.meetup_race[1].raceDate, "2027-03-15");
  assert.equal(v2.unreadTotal(g), 7, "정모 방 2(두 묶음에 있어도 한 번) + daily 5");
  const err = fakeDb({ [LIVE_RPC.roomGroups]: { data: null, error: { message: "MEET_AGE_REQUIRED", code: "P0001" } } });
  assert.equal((await v2.listRoomGroups(err)).error.code, "MEET_AGE_REQUIRED");
});

test("피드: 쪽 나누기 기준 · 범위 · 기록 붙은 글 · 검사 걸리면 서버 안 부름", async () => {
  const post = (i) => ({ id: `00000000-0000-4000-8000-00000000000${i}`, author_id: UUID, author_nickname: "피리", author_color: "#f60", body: `글 ${i}`, topic: null, region: "서울", created_at: `2026-12-11T00:0${i}:00Z`, edited_at: null, run_km: i === 1 ? "9.00" : null, run_sec: i === 1 ? 2700 : null, run_pace_sec: i === 1 ? 300 : null, cheer_count: 1, comment_count: "2", cheered: true, mine: false });
  const db = fakeDb({ [LIVE_RPC.listFeed]: (args) => ({ data: [post(1), post(2)].slice(0, args.p_limit), error: null }) });
  const page = await v2.listFeed(db, { limit: 2 });
  assert.deepEqual(page.data.next, { before: "2026-12-11T00:02:00Z", beforeId: post(2).id }, "꽉 찬 쪽이면 다음 기준");
  assert.deepEqual(page.data.posts[0].run, { km: 9, sec: 2700, paceSec: 300 });
  assert.equal(page.data.posts[1].run, null);
  assert.equal(page.data.posts[0].commentCount, 2);
  assert.equal((await v2.listFeed(db, { limit: 3 })).data.next, null, "덜 차면 끝");
  await v2.listFeed(db, { limit: 999 });
  assert.equal(db.calls.at(-1).args.p_limit, 50, "한 번에 50까지");
  assert.equal(db.calls.at(-1).args.p_region, null, "전체 보기는 동네 안 보냄");
  const quiet = fakeDb();
  assert.equal((await v2.listFeed(quiet, { scope: "region" })).error.code, "INVALID_INPUT");
  assert.equal((await v2.createFeedPost(quiet, { body: "   " })).error.text, "글 300자까지");
  assert.equal((await v2.createFeedPost(quiet, { body: "가".repeat(301) })).error.code, "INVALID_INPUT");
  assert.equal((await v2.createFeedPost(quiet, { body: "좋아요", topic: "잡담" })).error.code, "INVALID_INPUT");
  assert.equal((await v2.createFeedPost(quiet, { body: "좋아요", region: "전남광주" })).error.code, "INVALID_INPUT", "피드 동네는 서버 17곳 이름");
  assert.equal((await v2.addFeedComment(quiet, UUID, "가".repeat(201))).error.text, "댓글 200자까지");
  assert.equal(quiet.calls.length, 0);
  // 기록을 붙이면 km · 초는 서버가 기록에서 채움(화면 값 안 보냄)
  const w = fakeDb({ [LIVE_RPC.createFeedPost]: { data: { id: UUID, masked: true, warning: "연락처는 톡방 안에서만" }, error: null } });
  assert.deepEqual(await v2.createFeedPost(w, { body: " 9km ", activityId: UUID, runKm: 1, runSec: 60 }), { ok: true, data: { id: UUID, masked: true, warning: "연락처는 톡방 안에서만" } });
  assert.deepEqual(w.calls[0].args, { p_body: "9km", p_topic: null, p_region: null, p_activity_id: UUID, p_run_km: null, p_run_sec: null });
  // 서버 피드 범위와 같은 값
  assert.ok(SQL.includes(`p_topic not in (${v2.FEED_TOPICS.map((t) => `'${t}'`).join(", ")})`), "주제 목록 = 서버");
  assert.ok(SQL.includes(`p_region not in (${v2.FEED_REGIONS.map((t) => `'${t}'`).join(",")})`), "동네 목록 = 서버");
});

test("이전 말 더 보기: 가장 오래된 시각 · 앞에 붙일 때 겹침 없음", () => {
  assert.equal(v2.olderCursor([]), null);
  assert.equal(v2.olderCursor([{ createdAt: "2026-12-11T00:05:00Z" }, { createdAt: "2026-12-11T00:01:00Z" }]), "2026-12-11T00:01:00Z");
  assert.deepEqual(v2.mergeOlder([{ id: "a" }, { id: "b" }], [{ id: "b" }, { id: "c" }]).map((m) => m.id), ["a", "b", "c"]);
});

/** 가짜 문서 · 시계. */
function fakeDoc(state = "visible") {
  const fns = new Set();
  return { visibilityState: state, addEventListener: (_t, fn) => fns.add(fn), removeEventListener: (_t, fn) => fns.delete(fn), set(next) { this.visibilityState = next; for (const fn of [...fns]) fn(); }, get listeners() { return fns.size; } };
}
function fakeTimers() {
  const live = new Map();
  let n = 0;
  return { live, setInterval: (fn, ms) => { n += 1; live.set(n, { fn, ms }); return n; }, clearInterval: (id) => live.delete(id), tick() { for (const { fn } of live.values()) fn(); } };
}

test("보이는 동안만 60초마다(숨기면 멈춤 · 다시 보이면 바로 한 번) · 끄면 깨끗", () => {
  const doc = fakeDoc("visible");
  const timers = fakeTimers();
  let runs = 0;
  const stop = v2.pollWhileVisible(doc, () => { runs += 1; }, 60_000, timers);
  assert.equal(runs, 1, "열자마자 한 번");
  assert.equal([...timers.live.values()][0].ms, 60_000);
  timers.tick();
  assert.equal(runs, 2);
  doc.set("hidden");
  assert.equal(timers.live.size, 0, "숨기면 시계 없음");
  timers.tick();
  assert.equal(runs, 2);
  doc.set("visible");
  assert.equal(runs, 3, "다시 보이면 바로");
  doc.set("visible");
  assert.equal(timers.live.size, 1, "시계 하나만");
  stop();
  assert.equal(timers.live.size, 0);
  assert.equal(doc.listeners, 0);
  const hiddenStart = fakeDoc("hidden");
  let r2 = 0;
  v2.pollWhileVisible(hiddenStart, () => { r2 += 1; }, 60_000, fakeTimers());
  assert.equal(r2, 0, "숨긴 채 열면 안 부름");
});

test("방 실시간은 보이는 동안만 구독(숨기면 끊고 · 돌아오면 다시 + 놓친 말 받기)", () => {
  const doc = fakeDoc("visible");
  let subs = 0, offs = 0, resumes = 0;
  const stop = v2.subscribeWhileVisible(doc, () => { subs += 1; return () => { offs += 1; }; }, () => { resumes += 1; });
  assert.deepEqual([subs, offs, resumes], [1, 0, 0]);
  doc.set("hidden");
  assert.deepEqual([subs, offs, resumes], [1, 1, 0]);
  doc.set("hidden");
  doc.set("visible");
  assert.deepEqual([subs, offs, resumes], [2, 1, 1]);
  stop();
  assert.deepEqual([subs, offs, resumes], [2, 2, 1]);
  assert.equal(doc.listeners, 0);
});

test("이 파일은 금지 길을 쓰지 않음(표 직접 쓰기 · 서비스 열쇠 · 주소창)", () => {
  const src = readFileSync(fileURLToPath(new URL("../lib/live/meet-v2.ts", import.meta.url)), "utf8").replace(/\/\/[^\n]*/g, "");
  for (const bad of [/\.insert\(/, /\.query\(/, /service_role/i, /location\./, /localStorage/, /console\./]) assert.doesNotMatch(src, bad);
});

// ── ⑲ 19-S2: 눈에 띄는 것(pin.hint) · 여러 동네 정모 목록 ──
test("pin.hint: 빈칸 줄여 보냄 · 빈 글이면 안 보냄(옛 모양) · 40자 넘으면 서버와 같은 한 줄", () => {
  const P = (pin) => v2.meetupV2Problem({ ...base(), pin }, NOW);
  assert.equal(P({ ...base().pin, hint: "나".repeat(40) }), null);
  assert.equal(P({ ...base().pin, hint: "나".repeat(41) }).code, "PIN_HINT");
  assert.equal(P({ ...base().pin, hint: "   " }), null);
  assert.equal(v2.MEETUP_V2_LIMITS.pinHintMax, 40);
  assert.ok(SQL.includes("char_length(pin_hint) between 1 and 40") && SQL.includes("char_length(v_hint) > 40"), "40자 = 서버 제약 · 검사");
  assert.deepEqual(v2.meetupV2Payload({ ...base(), pin: { ...base().pin, hint: "  편의점 앞   ·  2번 출구 " } }).pin,
    { lat: 37.5501, lon: 126.9101, label: "망원 유수지 입구", hint: "편의점 앞 · 2번 출구" });
  for (const hint of [undefined, null, "", "   "]) {
    assert.deepEqual(v2.meetupV2Payload({ ...base(), pin: { ...base().pin, hint } }).pin, { lat: 37.5501, lon: 126.9101, label: "망원 유수지 입구" }, `hint ${JSON.stringify(hint)} → 키 없음`);
  }
});

test("createMeetupAt: 돌려받은 pin.hint 는 있을 때만 붙임", async () => {
  const answer = (pin) => fakeDb({ [LIVE_RPC.createMeetupAt]: { data: { meetup_id: UUID, status: "recruiting", pin }, error: null } });
  const a = await v2.createMeetupAt(answer({ lat: 37.5501, lon: 126.9101, label: "망원나들목 앞", hint: "편의점 앞" }), base(), NOW);
  assert.deepEqual(a.ok && a.data.pin, { lat: 37.5501, lon: 126.9101, label: "망원나들목 앞", hint: "편의점 앞" });
  const b = await v2.createMeetupAt(answer({ lat: 37.5501, lon: 126.9101, label: "망원나들목 앞" }), base(), NOW);
  assert.deepEqual(b.ok && b.data.pin, { lat: 37.5501, lon: 126.9101, label: "망원나들목 앞" });
});

test("listMeetupsIn: 동네 이름만 보냄(좌표 0) · 겹침 · 빈 값 빼기 · 30곳 · 200줄 · 줄 → 화면 모양", async () => {
  const db = fakeDb({ [LIVE_RPC.listMeetupsIn]: { data: [
    { id: UUID, host_id: UUID, room_id: null, meet_place_id: UUID, region_code: "서울 마포구", title: "망원 새벽", description: "", starts_at: "2026-12-14T22:00:00Z",
      distance_m: null, pace_label: "5:30", beginner_welcome: true, capacity: 12, going_count: 1, status: "recruiting", masked: false, attendance_checked_at: null,
      pin_lat: 37.5501, pin_lon: 126.9102, pin_label: "망원나들목 앞", pin_hint: "편의점 앞", pace_groups: ["5:30", "walkrun"], distance_m2: 500, capacity2: 2, min_members2: 2, going_count2: 1,
      place_name: "망원한강공원", place_category: "park", place_lat: 37.555, place_lon: 126.897, my_status: "going" },
    { id: UUID, host_id: UUID, room_id: "c-x", meet_place_id: UUID, region_code: "서울 마포구", title: "옛 정모", description: "설명", starts_at: "2026-12-15T22:00:00Z",
      distance_m: 10000, pace_label: "6:00", beginner_welcome: false, capacity: 10, going_count: 3, status: "confirmed", masked: false, attendance_checked_at: null,
      pin_lat: null, pin_lon: null, pin_label: null, pin_hint: null, pace_groups: null, distance_m2: null, capacity2: null, min_members2: null, going_count2: null,
      place_name: "망원한강공원", place_category: "park", place_lat: 37.555, place_lon: 126.897, my_status: null },
  ], error: null } });
  const r = await v2.listMeetupsIn(db, [" 서울 마포구 ", "서울 마포구", "", "서울 서대문구"]);
  assert.ok(r.ok);
  assert.deepEqual(db.calls[0].args, { p_region_codes: ["서울 마포구", "서울 서대문구"], p_from: null, p_limit: 200 });
  assert.ok(!JSON.stringify(db.calls[0].args).match(/lat|lon|\d+\.\d{3,}/), "보내는 인자에 좌표 없음");
  const [a, b] = r.data;
  assert.deepEqual(a.pin, { lat: 37.5501, lon: 126.9102, label: "망원나들목 앞", hint: "편의점 앞" });
  assert.equal(a.capacity, 2); assert.equal(a.distanceM, 500); assert.deepEqual(a.paceGroups, ["5:30", "walkrun"]); assert.equal(a.mine, "going");
  assert.equal(b.pin, null); assert.equal(b.capacity, 10); assert.equal(b.goingCount, 3); assert.equal(b.distanceM, 10000); assert.deepEqual(b.paceGroups, ["6:00"]);
  assert.deepEqual(b.place, { name: "망원한강공원", category: "park", lat: 37.555, lon: 126.897 });
  const empty = fakeDb();
  assert.deepEqual(await v2.listMeetupsIn(empty, ["", " "]), { ok: true, data: [] });
  assert.equal(empty.calls.length, 0, "동네가 없으면 부르지 않음");
  const many = Array.from({ length: 31 }, (_, i) => `서울 ${i}구`);
  assert.equal((await v2.listMeetupsIn(fakeDb(), many)).error.code, "INVALID_INPUT");
  const big = fakeDb({ [LIVE_RPC.listMeetupsIn]: { data: [], error: null } });
  await v2.listMeetupsIn(big, ["서울 마포구"], { limit: 999 });
  assert.equal(big.calls[0].args.p_limit, 200);
  assert.ok(SQL.includes("cardinality(p_region_codes) not between 1 and 30") && SQL.includes("least(greatest(coalesce(p_limit, 200), 1), 200)"), "30곳 · 200줄 = 서버");
});

test("장소 고르기 + 눈에 띄는 것: 맨 위 hint 로 보냄 · 핀이면 pin.hint · 입력 30자 / 서버 40자 · 돌려받은 hint", async () => {
  const place = { ...base(), pin: null, placeId: UUID };
  assert.deepEqual(v2.meetupV2Payload({ ...place, hint: "  남문   앞 " }).hint, "남문 앞");
  assert.equal(v2.meetupV2Payload({ ...place, hint: "  " }).hint, undefined, "빈 글이면 안 보냄");
  assert.equal(v2.meetupV2Payload({ ...base(), hint: "2번 출구 쪽" }).pin.hint, "2번 출구 쪽", "핀이면 pin.hint 로");
  assert.equal(v2.meetupV2Payload({ ...base(), hint: "2번 출구 쪽" }).hint, undefined, "두 칸에 다 보내지 않음(서버 INVALID_INPUT)");
  assert.equal(v2.meetupV2Problem({ ...place, hint: "라".repeat(41) }, NOW).code, "PIN_HINT");
  assert.equal(v2.meetupV2Problem({ ...place, hint: "라".repeat(40) }, NOW), null);
  assert.equal(v2.MEETUP_V2_LIMITS.pinHintInputMax, 30);
  assert.ok(SQL.includes("'with_room', 'hint')"), "create_meetup_at 이 hint 칸을 앎");
  const db = fakeDb({ [LIVE_RPC.createMeetupAt]: { data: { meetup_id: UUID, status: "recruiting", pin: null, hint: "남문 앞" }, error: null } });
  const r = await v2.createMeetupAt(db, { ...place, hint: "남문 앞" }, NOW);
  assert.equal(r.ok && r.data.hint, "남문 앞");
  assert.deepEqual(db.calls[0].args.p.hint, "남문 앞");
  const row = v2.toMeetupInRegion({ id: UUID, host_id: UUID, meet_place_id: UUID, title: "t", starts_at: "2026-12-14T22:00:00Z", status: "recruiting", capacity: 10, going_count: 1, pin_lat: null, pin_lon: null, pin_hint: "남문 앞" });
  assert.equal(row.pin, null); assert.equal(row.hint, "남문 앞");
});

test("meetupCountsIn(손님용): 동네 이름 · 날짜만 보냄 · 수만 받음 · 합 · 동네별 합", async () => {
  const db = fakeDb({ [LIVE_RPC.meetupCountsIn]: { data: [
    { region_code: "서울 구로구", day: "2026-12-12", weekday: 6, meetups: 2 },
    { region_code: "서울 구로구", day: "2026-12-13", weekday: 0, meetups: 3 },
    { region_code: "서울 양천구", day: "2026-12-13", weekday: 0, meetups: 1 },
  ], error: null } });
  const r = await v2.meetupCountsIn(db, [" 서울 구로구", "서울 구로구", "서울 양천구"], { days: 99 });
  assert.ok(r.ok);
  assert.deepEqual(db.calls[0].args, { p_region_codes: ["서울 구로구", "서울 양천구"], p_days: 14 });
  assert.equal(r.data.total, 6);
  assert.deepEqual(r.data.byRegion, { "서울 구로구": 5, "서울 양천구": 1 });
  assert.deepEqual(r.data.lines[0], { regionCode: "서울 구로구", day: "2026-12-12", weekday: 6, meetups: 2 });
  for (const line of r.data.lines) assert.deepEqual(Object.keys(line).sort(), ["day", "meetups", "regionCode", "weekday"], "수 말고 다른 칸 없음");
  assert.equal((await v2.meetupCountsIn(fakeDb(), ["서울 구로구"], { from: "12/12" })).error.code, "INVALID_INPUT");
  const none = fakeDb();
  assert.deepEqual(await v2.meetupCountsIn(none, []), { ok: true, data: { lines: [], total: 0, byRegion: {} } });
  assert.equal(none.calls.length, 0);
  assert.ok(SQL.includes("returns table (region_code text, day date, weekday smallint, meetups integer)"), "서버 모양과 같음");
});
