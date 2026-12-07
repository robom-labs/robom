// 서버 자료 층(lib/live) 단위 시험: 가짜 Supabase 클라이언트(mocked client)를 끼워 함수마다
// ① 부르는 서버 이름·인자 ② 돌려받은 줄을 화면 모양으로 바꾸기 ③ 서버 오류 → 명사형 한 줄 을 본다. 빌드 없이 .ts 를 바로 불러온다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const live = await import("../lib/live/api.ts");
const { liveDbFromClient } = await import("../lib/live/db.ts");
const { toLiveError, ERROR_TEXT } = await import("../lib/live/errors.ts");
const stickers = await import("../lib/live/stickers.ts");
const view = await import("../lib/live/view.ts");

const ME = "00000000-0000-4000-8000-0000000000a1";
const B = "00000000-0000-4000-8000-0000000000b1";

/** 가짜 supabase-js 클라이언트. rpc·from(select/insert)·channel 을 흉내 내고 부른 것을 calls 에 남긴다. */
function fakeClient({ rpc = {}, from = {}, insert = {} } = {}) {
  const calls = [];
  const channels = [];
  const removed = [];
  const answer = (handler, input, fallback) => Promise.resolve(typeof handler === "function" ? handler(input) : handler ?? fallback);
  const client = {
    calls, channels, removed,
    rpc(fn, args) { calls.push({ rpc: fn, args }); return answer(rpc[fn], args, { data: null, error: null }); },
    from(table) {
      const q = { table, select: null, filters: [], order: null, limit: null };
      const builder = {
        then(resolve, reject) { calls.push({ from: table, ...q }); return answer(from[table], q, { data: [], error: null }).then(resolve, reject); },
        order(col, options) { q.order = [col, options.ascending]; return builder; },
        limit(count) { q.limit = count; return builder; },
      };
      for (const op of ["eq", "neq", "in", "gt", "gte", "lt", "lte", "is", "like"]) builder[op] = (col, value) => { q.filters.push([op, col, value]); return builder; };
      return {
        select(columns) { q.select = columns; return builder; },
        insert(row) { calls.push({ insert: table, row }); return answer(insert[table], row, { error: null }); },
      };
    },
    channel(name) {
      const ch = { name, listeners: [], on(type, filter, cb) { ch.listeners.push({ type, filter, cb }); return ch; }, subscribe(cb) { cb?.("SUBSCRIBED"); return ch; } };
      channels.push(ch);
      return ch;
    },
    removeChannel(ch) { removed.push(ch); return Promise.resolve("ok"); },
  };
  return { client, db: liveDbFromClient(client) };
}
const rpcCall = (client, name) => client.calls.find((call) => call.rpc === name);
const fromCalls = (client, table) => client.calls.filter((call) => call.from === table);
const serverFail = (code, hint = "") => ({ data: null, error: { message: code, code: "P0001", hint } });

// ── 오류 ──
test("오류: 서버 코드 → 명사형 한 줄, hint 가 날짜·온도를 담는 코드는 hint 를 쓴다", () => {
  assert.deepEqual(toLiveError({ message: "MEET_AGE_REQUIRED", code: "P0001", hint: "만 19세부터" }).text, "만 19세부터");
  assert.equal(toLiveError({ message: "ROOM_NEEDS_3", code: "P0001", hint: "3명 이상 방만 대화" }).code, "ROOM_NEEDS_3");
  assert.equal(toLiveError({ message: "MUTED", code: "P0001", hint: "말 막힘 · 12.07 21:00까지" }).text, "말 막힘 · 12.07 21:00까지");
  assert.equal(toLiveError({ message: "SANCTIONED", code: "P0001", hint: "" }).text, "이용 제한 중");
  assert.equal(toLiveError({ message: "메시지를 잠시 쉬었다 보내 주세요." }).code, "RATE_LIMITED");
  assert.equal(toLiveError({ message: "같은 내용을 반복해서 보낼 수 없어요." }).code, "DUPLICATE_MESSAGE");
  assert.equal(toLiveError({ message: "소통 이용 규칙에 동의한 후 이용해 주세요." }).code, "COMMUNITY_RULES_REQUIRED");
  assert.equal(toLiveError({ message: "invalid title", code: "22023" }).code, "INVALID_INPUT");
  assert.equal(toLiveError({ message: "JWT expired", code: "PGRST301" }).code, "AUTH_REQUIRED");
  assert.equal(toLiveError({ message: "TypeError: Failed to fetch" }).code, "NETWORK");
  assert.equal(toLiveError({ message: "SOME_NEW_CODE", hint: "새 규칙" }).text, "새 규칙");
  assert.equal(toLiveError(null), null);
  // 모든 문구: 명사형(늘인 문장 끝말 없음), 한 줄, 짧게
  for (const [code, text] of Object.entries(ERROR_TEXT)) {
    assert.doesNotMatch(text, /(습니다|해요|어요|세요|있어요|드려요)$/, `${code}: ${text}`);
    assert.ok(text.length <= 24 && !text.includes("\n"), `${code}: ${text}`);
  }
});

// ── 가입 상태 · 내 목표 ──
test("가입 상태: get_signup_state 를 읽고 질문 답을 고른다", async () => {
  const { client, db } = fakeClient({ rpc: { get_signup_state: { data: { terms_ok: true, profile_ok: true, quiz_ok: true, nickname: "달팽이", region_label: "서울 마포구", quiz: { goals: ["record", "race"], level: "recent", days: [1, 3, 5], race_id: "seoul-marathon" } }, error: null } } });
  const state = await live.getSignupState(db);
  assert.equal(state.ok, true);
  assert.deepEqual(state.data.quiz, { goals: ["record", "race"], level: "recent", days: [1, 3, 5], raceId: "seoul-marathon" });
  assert.equal(state.data.nickname, "달팽이");
  assert.ok(rpcCall(client, "get_signup_state"));
  const quiz = await live.getQuiz(db);
  assert.deepEqual(quiz.data.goals, ["record", "race"]);
  const failing = fakeClient({ rpc: { get_signup_state: { data: null, error: { message: "authentication required", code: "42501" } } } });
  const failed = await live.getSignupState(failing.db);
  assert.equal(failed.ok, false);
  assert.equal(failed.error.text, "로그인 필요");
});

test("내 목표 저장: 서버와 같은 검사 뒤 save_welcome_quiz(p_answers) — 대회가 아니면 race_id 는 비움", async () => {
  assert.equal(live.quizProblem({ goals: [], level: "none", days: [1, 3], raceId: null }), "목표 1~3개");
  assert.equal(live.quizProblem({ goals: ["finish", "record", "health", "diet"], level: "none", days: [1, 3], raceId: null }), "목표 1~3개");
  assert.equal(live.quizProblem({ goals: ["walk"], level: "none", days: [1, 3], raceId: null }), "목표 1~3개");
  assert.equal(live.quizProblem({ goals: ["finish"], level: null, days: [1, 3], raceId: null }), "지금 실력 선택");
  assert.equal(live.quizProblem({ goals: ["finish"], level: "none", days: [1], raceId: null }), "요일 2일 이상");
  assert.equal(live.quizProblem({ goals: ["finish"], level: "none", days: [1, 7], raceId: null }), "요일 2일 이상");
  const { client, db } = fakeClient({ rpc: { save_welcome_quiz: { data: true, error: null } } });
  const bad = await live.saveQuiz(db, { goals: [], level: "none", days: [1, 3], raceId: null });
  assert.equal(bad.ok, false);
  assert.equal(client.calls.length, 0, "검사에서 막히면 서버를 부르지 않는다");
  const saved = await live.saveQuiz(db, { goals: ["health", "finish"], level: "10min", days: [5, 1, 3], raceId: "x" });
  assert.equal(saved.ok, true);
  assert.deepEqual(rpcCall(client, "save_welcome_quiz").args, { p_answers: { goals: ["health", "finish"], level: "10min", days: [1, 3, 5], race_id: null } });
  assert.equal(live.normalizeQuiz({ goal: "finish", level: "none", days: [0, 9, 2] }).goals[0], "finish");
  assert.deepEqual(live.normalizeQuiz({ goal: "finish", level: "none", days: [0, 9, 2] }).days, [0, 2]);
  assert.equal(live.normalizeQuiz(null), null);
});

// ── 모임 자격 ──
test("모임 자격: get_meet_eligibility 를 화면 모양으로(19세·제재·한도·스위치)", async () => {
  const raw = { meet_age_ok: false, birth_year_set: true, needs_birthday_check: true, sanctioned: false, sanction_until: null, meetup_join_banned_until: null, temp: "36.5", level: 1, runs: 0, account_days: 3, is_premium: false, crew_conditions_on: false, meet_min_temp_on: false, limits: { crew_rooms_owned: { used: 0, limit: 1 }, chat_rooms: { used: 2, limit: 3 } }, can_create_room: false, room_blockers: ["MEET_AGE_REQUIRED"], can_open_meetup: false, meetup_blockers: ["MEET_AGE_REQUIRED"] };
  const { db } = fakeClient({ rpc: { get_meet_eligibility: { data: raw, error: null } } });
  const result = await live.getMeetEligibility(db);
  assert.equal(result.ok, true);
  assert.equal(result.data.meetAgeOk, false);
  assert.equal(result.data.needsBirthdayCheck, true);
  assert.equal(result.data.temp, 36.5);
  assert.deepEqual(result.data.limits.chatRooms, { used: 2, limit: 3 }, "서버가 준 숫자 그대로");
  assert.deepEqual(result.data.roomBlockers, ["MEET_AGE_REQUIRED"]);
  assert.equal(live.parseEligibility(null).limits.chatRooms.limit, null, "한도 칸이 없으면 화면은 막지 않음(서버가 막음)");
});

test("생일 확인 · 출생연도 한 번: 인자 이름과 BIRTH_YEAR_LOCKED", async () => {
  const { client, db } = fakeClient({ rpc: { confirm_meet_birthday: { data: { meet_age_ok: true }, error: null }, set_birth_year_once: serverFail("BIRTH_YEAR_LOCKED", "출생연도 변경 · 고객센터") } });
  const confirmed = await live.confirmMeetBirthday(db, true);
  assert.deepEqual(confirmed, { ok: true, data: { meetAgeOk: true } });
  assert.deepEqual(rpcCall(client, "confirm_meet_birthday").args, { p_birthday_passed: true });
  const locked = await live.setBirthYearOnce(db, 1990, null);
  assert.equal(locked.ok, false);
  assert.equal(locked.error.code, "BIRTH_YEAR_LOCKED");
  assert.equal(locked.error.text, "출생연도 변경 불가 · 고객센터");
  assert.equal((await live.setBirthYearOnce(db, 1700)).ok, false);
});

// ── 방 ──
const roomRow = (id, patch = {}) => ({ id, title: "망원 토요 새벽런", kind: "crew", is_official: false, status: "open", owner_id: ME, sido: "서울", region_code: "서울 마포구", description: "", rules: "", member_count: 3, recruit_deadline: null, close_at: null, pinned_message_id: null, created_at: "2026-12-01T00:00:00Z", ...patch });

test("방 목록: 공식·크루방만, 닫힌 방 빼고, 시·도 거르기", async () => {
  const { client, db } = fakeClient({ from: { chat_rooms: { data: [roomRow("o-seoul", { kind: "official", is_official: true, owner_id: null, region_code: null })], error: null } } });
  const result = await live.listRooms(db, { sido: "서울" });
  assert.equal(result.ok, true);
  assert.equal(result.data[0].isOfficial, true);
  const call = fromCalls(client, "chat_rooms")[0];
  assert.deepEqual(call.filters, [["in", "kind", ["official", "crew"]], ["neq", "status", "closed"], ["eq", "sido", "서울"]]);
});

test("내 방: chat_members(내 줄) → chat_rooms, 옛 앱 방은 뺀다", async () => {
  const { client, db } = fakeClient({ from: {
    chat_members: { data: [{ room_id: "c-abc", role: "leader", muted_until: null, last_read_at: null }, { room_id: "daily", role: "member", muted_until: null, last_read_at: null }], error: null },
    chat_rooms: { data: [roomRow("c-abc"), roomRow("daily", { kind: "legacy" })], error: null },
  } });
  const result = await live.listMyRooms(db, ME);
  assert.deepEqual(result.data.map((room) => [room.id, room.role]), [["c-abc", "leader"]]);
  assert.deepEqual(fromCalls(client, "chat_members")[0].filters, [["eq", "user_id", ME]]);
  assert.deepEqual(fromCalls(client, "chat_rooms")[0].filters, [["in", "id", ["c-abc", "daily"]]]);
  const empty = fakeClient({ from: { chat_members: { data: [], error: null } } });
  assert.deepEqual((await live.listMyRooms(empty.db, ME)).data, []);
});

test("방 들어가기: 규칙 동의 없으면 막고, 있으면 소통 규칙 동의 → join_room(p_rules_agreed=true)", async () => {
  const { client, db } = fakeClient({ rpc: { join_room: { data: { room_id: "o-seoul", status: "paused", member_count: 1 }, error: null } } });
  const refused = await live.joinRoom(db, "o-seoul", false);
  assert.equal(refused.error.code, "RULES_REQUIRED");
  assert.equal(client.calls.length, 0);
  const joined = await live.joinRoom(db, "o-seoul", true);
  assert.deepEqual(joined.data, { roomId: "o-seoul", status: "paused", memberCount: 1, already: false });
  assert.deepEqual(client.calls.map((call) => call.rpc), ["record_user_consent", "join_room"]);
  assert.deepEqual(rpcCall(client, "record_user_consent").args, { next_consent_type: "COMMUNITY_RULES", next_consent_version: "2026-10-18", next_action: "ACCEPTED" });
  assert.deepEqual(rpcCall(client, "join_room").args, { p_room_id: "o-seoul", p_rules_agreed: true });
  const limit = fakeClient({ rpc: { join_room: serverFail("LIMIT_CHAT_ROOMS", "톡방 한도") } });
  assert.equal((await live.joinRoom(limit.db, "c-x", true)).error.text, "톡방 한도 다 참");
  const teen = fakeClient({ rpc: { join_room: serverFail("MEET_AGE_REQUIRED", "만 19세부터") } });
  assert.equal((await live.joinRoom(teen.db, "o-seoul", true)).error.text, "만 19세부터");
});

test("방 나가기 · 읽음", async () => {
  const { client, db } = fakeClient({ rpc: { leave_room: { data: { left: true, status: "paused" }, error: null } } });
  assert.deepEqual((await live.leaveRoom(db, "c-abc")).data, { left: true, status: "paused" });
  assert.deepEqual(rpcCall(client, "leave_room").args, { p_room_id: "c-abc" });
  assert.equal((await live.touchRoom(db, "c-abc")).ok, true);
  assert.deepEqual(rpcCall(client, "touch_room").args, { p_room_id: "c-abc" });
});

test("크루방 만들기: 이름 2~30자 · 규칙 동의 · create_crew_room 인자", async () => {
  const { client, db } = fakeClient({ rpc: { create_crew_room: { data: { room_id: "c-abcdefghijabcdefghij", status: "recruiting", recruit_deadline: "2026-12-13T00:00:00Z", title: "망원 새벽런", masked: false }, error: null } } });
  assert.equal((await live.createCrewRoom(db, { title: "a", rulesAgreed: true })).error.text, "방 이름 2~30자");
  assert.equal((await live.createCrewRoom(db, { title: "망원 새벽런", rulesAgreed: false })).error.code, "RULES_REQUIRED");
  const made = await live.createCrewRoom(db, { title: " 망원 새벽런 ", regionCode: "서울 마포구", rulesAgreed: true });
  assert.equal(made.data.status, "recruiting");
  assert.deepEqual(rpcCall(client, "create_crew_room").args, { p_title: "망원 새벽런", p_description: "", p_rules: "", p_region_code: "서울 마포구", p_rules_agreed: true });
  const owned = fakeClient({ rpc: { create_crew_room: serverFail("LIMIT_CREW_ROOMS_OWNED", "운영 크루방 한도") } });
  assert.equal((await live.createCrewRoom(owned.db, { title: "둘째 방", rulesAgreed: true })).error.code, "LIMIT_CREW_ROOMS_OWNED");
});

test("방 멤버: 역할 순서(방장 → 부방장 → 멤버) · 닉네임 · 온도", async () => {
  const { client, db } = fakeClient({
    from: {
      chat_members: { data: [{ user_id: B, role: "member", muted_until: null }, { user_id: ME, role: "leader", muted_until: null }], error: null },
      profiles: { data: [{ user_id: ME, nickname: "방장러너" }, { user_id: B, nickname: "멤버러너" }], error: null },
    },
    rpc: { get_running_temps: { data: [{ user_id: ME, temp: 36.5 }, { user_id: B, temp: "37.1" }], error: null } },
  });
  const result = await live.listRoomMembers(db, "c-abc");
  assert.deepEqual(result.data.map((member) => [member.nickname, member.role, member.temp]), [["방장러너", "leader", 36.5], ["멤버러너", "member", 37.1]]);
  assert.deepEqual(rpcCall(client, "get_running_temps").args.p_users.sort(), [ME, B].sort());
});

// ── 대화 ──
test("대화 목록: 그 방 ACTIVE 말, 새 것부터 받아 오래된 것 → 새 것으로", async () => {
  const rows = [
    { id: "m2", room_id: "c-abc", sender_id: B, body: "두 번째", sticker_id: null, masked: false, mask_kinds: [], created_at: "2026-12-06T01:00:00Z" },
    { id: "m1", room_id: "c-abc", sender_id: ME, body: "첫 번째", sticker_id: null, masked: false, mask_kinds: [], created_at: "2026-12-06T00:00:00Z" },
  ];
  const { client, db } = fakeClient({ from: { chat_messages: { data: rows, error: null } } });
  const result = await live.listMessages(db, "c-abc", { before: "2026-12-07T00:00:00Z", limit: 500 });
  assert.deepEqual(result.data.map((message) => message.id), ["m1", "m2"]);
  const call = fromCalls(client, "chat_messages")[0];
  assert.deepEqual(call.order, ["created_at", false]);
  assert.equal(call.limit, 100, "한 번에 100개까지");
  assert.deepEqual(call.filters, [["eq", "room_id", "c-abc"], ["eq", "status", "ACTIVE"], ["lt", "created_at", "2026-12-07T00:00:00Z"]]);
});

test("보내기: send_chat, 서버가 가렸으면 경고 한 줄 · 빈 말 · 500자 · 3명 전 방", async () => {
  const { client, db } = fakeClient({ rpc: { send_chat: { data: { id: "m9", body: "번호 (가림) 로", masked: true, mask_kinds: ["phone"], warning: "연락처는 톡방 안에서만" }, error: null } } });
  assert.equal((await live.sendChat(db, "c-abc", "   ")).error.text, "빈 말");
  assert.equal((await live.sendChat(db, "c-abc", "가".repeat(501))).error.text, "500자까지");
  const sent = await live.sendChat(db, "c-abc", " 번호 010-1234-5678 로 ");
  assert.deepEqual(sent.data, { id: "m9", body: "번호 (가림) 로", masked: true, maskKinds: ["phone"], warning: "연락처는 톡방 안에서만" });
  assert.deepEqual(rpcCall(client, "send_chat").args, { p_room_id: "c-abc", p_body: "번호 010-1234-5678 로" });
  const paused = fakeClient({ rpc: { send_chat: serverFail("ROOM_NOT_OPEN", "3명 모이면 열림") } });
  assert.equal((await live.sendChat(paused.db, "o-seoul", "안녕하세요")).error.text, "3명 모이면 열림");
  const muted = fakeClient({ rpc: { send_chat: serverFail("MUTED", "말 막힘 · 12.07 21:00까지") } });
  assert.equal((await live.sendChat(muted.db, "c-abc", "안녕")).error.text, "말 막힘 · 12.07 21:00까지");
});

test("이모티콘 보내기: send_sticker(p_sticker_id) · 연속 3개 한도", async () => {
  const { client, db } = fakeClient({ rpc: { send_sticker: { data: { id: "m10", sticker_id: "shoe-01" }, error: null } } });
  assert.deepEqual((await live.sendSticker(db, "c-abc", "shoe-01")).data, { id: "m10", stickerId: "shoe-01" });
  assert.deepEqual(rpcCall(client, "send_sticker").args, { p_room_id: "c-abc", p_sticker_id: "shoe-01" });
  assert.equal((await live.sendSticker(db, "c-abc", "Bad Id")).ok, false);
  const limited = fakeClient({ rpc: { send_sticker: serverFail("STICKER_LIMIT", "이모티콘 연속 3개까지") } });
  assert.equal((await live.sendSticker(limited.db, "c-abc", "shoe-02")).error.text, "이모티콘 연속 3개까지");
});

test("새 말 알림(Realtime): chat_messages INSERT · 그 방 거르기 · 끊기", async () => {
  const { client, db } = fakeClient();
  const got = [];
  const statuses = [];
  const stop = live.subscribeRoomMessages(db, "c-abc", (message) => got.push(message.id), (status) => statuses.push(status));
  const channel = client.channels[0];
  assert.equal(channel.name, "room:c-abc");
  assert.deepEqual(channel.listeners[0].filter, { event: "INSERT", schema: "public", table: "chat_messages", filter: "room_id=eq.c-abc" });
  channel.listeners[0].cb({ new: { id: "m1", room_id: "c-abc", sender_id: B, body: "안녕", status: "ACTIVE", created_at: "2026-12-06T00:00:00Z" } });
  channel.listeners[0].cb({ new: { id: "m2", room_id: "c-other", sender_id: B, body: "딴 방", status: "ACTIVE" } });
  channel.listeners[0].cb({ new: { id: "m3", room_id: "c-abc", sender_id: B, body: "가린 말", status: "QUARANTINED" } });
  assert.deepEqual(got, ["m1"]);
  assert.deepEqual(statuses, ["SUBSCRIBED"]);
  stop();
  assert.equal(client.removed[0], channel);
});

test("이모티콘 목록 · 사이트 이모티콘 ↔ 서버 id", async () => {
  const { client, db } = fakeClient({ from: { stickers: { data: [{ id: "shoe-01", set_id: "shoe-friends", label: "화이팅", asset_path: "stickers/shoe/01.svg", sort_order: 1 }], error: null } } });
  const result = await live.listStickers(db);
  assert.equal(result.data[0].setId, "shoe-friends");
  assert.deepEqual(fromCalls(client, "stickers")[0].filters, [["eq", "status", "ACTIVE"]]);
  assert.equal(stickers.stickerServerId("meetup", 3), "meetup-03");
  assert.deepEqual(stickers.stickerFromServerId("weather-16"), { set: "weather", n: 16 });
  assert.equal(stickers.stickerFromServerId("qa-hi"), null);
  assert.equal(stickers.stickerFromServerId("Shoe-1"), null);
  const sql = stickers.stickerSeedSql([{ set: "shoe", n: 1, label: "화이팅" }, { set: "race", n: 2, label: null }]);
  assert.match(sql, /\('shoe-01', 'shoe-friends', 'stickers\/shoe\/01\.svg', '화이팅', 1, 'ACTIVE'\)/);
  assert.match(sql, /update public\.sticker_sets set status = 'ACTIVE' where id in \('shoe-friends', 'race-day'\)/);
  assert.deepEqual(stickers.stickerFromServerId("pigeon-16"), { set: "pigeon", n: 16 });
  assert.equal(stickers.serverStickerSet("shoe"), "shoe-friends");
  assert.equal(stickers.serverStickerSet("sweaty"), "sweaty-set");
  const newSet = stickers.stickerSeedSql([{ set: "sweaty", n: 1, label: "땀범벅" }], { sweaty: "땀범벅 러너" });
  assert.match(newSet, /insert into public\.sticker_sets\(id, title, sort_order, stage, status\) values\n  \('sweaty-set', '땀범벅 러너', 9, 1, 'HIDDEN'\)\non conflict \(id\) do nothing;/);
  assert.match(newSet, /\('sweaty-01', 'sweaty-set', 'stickers\/sweaty\/01\.svg', '땀범벅', 1, 'ACTIVE'\)/);
  assert.doesNotMatch(sql, /insert into public\.sticker_sets/, "migration 에 있는 세트는 세트 줄을 다시 넣지 않음");
});

// ── 정모 ──
const meetupRow = (id, patch = {}) => ({ id, host_id: B, room_id: null, meet_place_id: "p1", region_code: "서울 마포구", title: "토요일 한강 10K", description: "", starts_at: "2026-12-12T22:00:00Z", distance_m: 10000, pace_label: "6:00", beginner_welcome: true, capacity: 15, going_count: 4, status: "recruiting", masked: false, attendance_checked_at: null, ...patch });

test("정모 목록: 지역·시각 거르기 → 장소·연 사람 닉네임·온도·내 참석 붙이기", async () => {
  const { client, db } = fakeClient({
    from: {
      meetups: { data: [meetupRow("u1"), meetupRow("u2", { host_id: ME })], error: null },
      meet_places: { data: [{ id: "p1", name: "망원한강공원", category: "riverside", lat: 37.55, lon: 126.9, region_code: "서울 마포구" }], error: null },
      profiles: { data: [{ user_id: B, nickname: "연남새벽" }, { user_id: ME, nickname: "나" }], error: null },
      meetup_members: { data: [{ meetup_id: "u1", status: "going" }], error: null },
    },
    rpc: { get_running_temps: { data: [{ user_id: B, temp: 38.4 }], error: null } },
  });
  const result = await live.listMeetups(db, { userId: ME, regionCode: "서울 마포구", from: "2026-12-06T00:00:00Z" });
  assert.equal(result.ok, true);
  assert.equal(result.data[0].place.name, "망원한강공원");
  assert.equal(result.data[0].hostNickname, "연남새벽");
  assert.equal(result.data[0].hostTemp, 38.4);
  assert.equal(result.data[0].mine, "going");
  assert.equal(result.data[1].mine, null);
  assert.deepEqual(fromCalls(client, "meetups")[0].filters, [["in", "status", ["recruiting", "confirmed"]], ["gte", "starts_at", "2026-12-06T00:00:00Z"], ["eq", "region_code", "서울 마포구"]]);
  const bySido = fakeClient();
  await live.listMeetups(bySido.db, { sido: "부산" });
  assert.deepEqual(fromCalls(bySido.client, "meetups")[0].filters.at(-1), ["like", "region_code", "부산 %"]);
});

test("정모 장소: 쓰는 곳만, 동네 거르기", async () => {
  const { client, db } = fakeClient({ from: { meet_places: { data: [{ id: "p1", name: "망원한강공원", category: "riverside", lat: "37.55", lon: "126.9", region_code: "서울 마포구" }], error: null } } });
  const result = await live.listMeetPlaces(db, { regionCode: "서울 마포구" });
  assert.equal(result.data[0].lat, 37.55);
  assert.deepEqual(fromCalls(client, "meet_places")[0].filters, [["eq", "status", "ACTIVE"], ["eq", "region_code", "서울 마포구"]]);
});

test("정모 열기: 시각·인원·이름 검사 뒤 create_meetup 인자 그대로", async () => {
  const now = new Date("2026-12-06T00:00:00Z"); // 한국 09:00
  assert.equal(live.meetupTimeProblem("2026-12-06T01:00:00Z", now), "출발 3시간 전까지 열기");
  assert.equal(live.meetupTimeProblem("2026-12-25T00:00:00Z", now), "2주 안 날짜만");
  assert.equal(live.meetupTimeProblem("2026-12-07T14:00:00Z", now), "모이는 시각 05:00~22:00", "한국 23:00");
  assert.equal(live.meetupTimeProblem("2026-12-07T22:00:00Z", now), null, "한국 07:00");
  const { client, db } = fakeClient({ rpc: { create_meetup: { data: { meetup_id: "u9", status: "recruiting", masked: false }, error: null } } });
  const input = { placeId: "p1", startsAt: "2026-12-07T22:00:00Z", capacity: 12, title: "일요일 새벽 8K", distanceM: 8000, paceLabel: "6:30", beginnerWelcome: true };
  assert.equal((await live.createMeetup(db, { ...input, capacity: 3 }, now)).error.code, "MEETUP_CAPACITY");
  assert.equal((await live.createMeetup(db, { ...input, paceLabel: "abc" }, now)).ok, false);
  assert.equal((await live.createMeetup(db, { ...input, title: "a" }, now)).ok, false);
  const made = await live.createMeetup(db, input, now);
  assert.deepEqual(made.data, { meetupId: "u9", status: "recruiting", masked: false });
  assert.deepEqual(rpcCall(client, "create_meetup").args, { p_meet_place_id: "p1", p_starts_at: "2026-12-07T22:00:00Z", p_capacity: 12, p_title: "일요일 새벽 8K", p_description: "", p_distance_m: 8000, p_pace_label: "6:30", p_beginner_welcome: true, p_room_id: null });
  const banned = fakeClient({ rpc: { create_meetup: serverFail("MEETUP_JOIN_BANNED", "정모 막힘 · 01.05까지") } });
  assert.equal((await live.createMeetup(banned.db, input, now)).error.text, "정모 막힘 · 01.05까지");
});

test("정모 참석 · 취소(늦은 취소) · 연 사람 취소", async () => {
  const { client, db } = fakeClient({ rpc: {
    join_meetup: { data: { meetup_id: "u1", going_count: 5 }, error: null },
    leave_meetup: { data: { left: true, late: true, going_count: 4 }, error: null },
    cancel_meetup: { data: { cancelled: true }, error: null },
  } });
  assert.deepEqual((await live.joinMeetup(db, "u1")).data, { goingCount: 5, already: false });
  assert.deepEqual((await live.leaveMeetup(db, "u1")).data, { left: true, late: true, goingCount: 4 });
  assert.deepEqual((await live.cancelMeetup(db, "u1")).data, { cancelled: true });
  for (const name of ["join_meetup", "leave_meetup", "cancel_meetup"]) assert.deepEqual(rpcCall(client, name).args, { p_meetup_id: "u1" });
  const full = fakeClient({ rpc: { join_meetup: serverFail("MEETUP_FULL", "자리 없음") } });
  assert.equal((await live.joinMeetup(full.db, "u1")).error.text, "자리 없음");
  const host = fakeClient({ rpc: { leave_meetup: serverFail("HOST_USE_CANCEL", "방장은 정모 취소로") } });
  assert.equal((await live.leaveMeetup(host.db, "u1")).error.text, "연 사람은 정모 취소로");
});

test("정모 멤버 · 출석 확인(겹침 막기)", async () => {
  const { client, db } = fakeClient({
    from: { meetup_members: { data: [{ user_id: ME, is_host: true, status: "going" }, { user_id: B, is_host: false, status: "going" }], error: null }, profiles: { data: [{ user_id: B, nickname: "멤버러너" }], error: null } },
    rpc: { confirm_meetup_attendance: { data: { attended: 3, no_show: 1, temp_counted: true }, error: null } },
  });
  const members = await live.listMeetupMembers(db, "u1");
  assert.deepEqual(members.data.map((member) => [member.isHost, member.nickname]), [[true, "러너"], [false, "멤버러너"]]);
  assert.equal((await live.confirmAttendance(db, "u1", [B], [B])).error.code, "ATTENDANCE_OVERLAP");
  const result = await live.confirmAttendance(db, "u1", [B], ["c"]);
  assert.deepEqual(result.data, { attended: 3, noShow: 1, tempCounted: true });
  assert.deepEqual(rpcCall(client, "confirm_meetup_attendance").args, { p_meetup_id: "u1", p_attended: [B], p_no_show: ["c"] });
});

// ── 칭찬 · 온도 ──
test("칭찬: 항목 1~5개 · praise_runner 인자 · 이미 칭찬", async () => {
  const { client, db } = fakeClient({ rpc: { praise_runner: { data: { saved: true, temp_counted: true }, error: null } } });
  assert.equal((await live.praiseRunner(db, "u1", B, [])).ok, false);
  assert.equal((await live.praiseRunner(db, "u1", B, ["bogus"])).ok, false);
  assert.deepEqual((await live.praiseRunner(db, "u1", B, ["kind", "kind", "pace"])).data, { tempCounted: true });
  assert.deepEqual(rpcCall(client, "praise_runner").args, { p_meetup_id: "u1", p_receiver: B, p_categories: ["kind", "pace"] });
  const again = fakeClient({ rpc: { praise_runner: serverFail("ALREADY_PRAISED", "이미 칭찬") } });
  assert.equal((await live.praiseRunner(again.db, "u1", B, ["kind"])).error.text, "이미 칭찬함");
});

test("러닝 온도: 여러 명 한 번에(100명까지) · 빈 목록은 서버를 안 부름 · 내 원장", async () => {
  const { client, db } = fakeClient({ rpc: {
    get_running_temps: { data: [{ user_id: B, temp: "37.2" }], error: null },
    get_my_temp_history: { data: [{ id: 7, delta: "-1.0", reason: "meetup_noshow", label: "정모 노쇼", note: "토요일 10K", day_key: "2026-12-05", created_at: "2026-12-05T01:00:00Z", appealable: true }], error: null },
  } });
  assert.equal((await live.getRunningTemps(db, [])).data.size, 0);
  assert.equal(client.calls.length, 0);
  const many = Array.from({ length: 130 }, (_, index) => `u${index}`);
  await live.getRunningTemps(db, [...many, B]);
  assert.equal(rpcCall(client, "get_running_temps").args.p_users.length, 100);
  assert.equal((await live.getRunningTemps(db, [B])).data.get(B), 37.2);
  const history = await live.getMyTempHistory(db, { limit: 20 });
  assert.deepEqual(history.data[0], { id: 7, delta: -1, reason: "meetup_noshow", label: "정모 노쇼", note: "토요일 10K", dayKey: "2026-12-05", createdAt: "2026-12-05T01:00:00Z", appealable: true });
  assert.deepEqual(rpcCall(client, "get_my_temp_history").args, { p_limit: 20, p_before: null });
  const teen = fakeClient({ rpc: { get_running_temps: serverFail("MEET_AGE_REQUIRED", "만 19세부터") } });
  assert.equal((await live.getRunningTemps(teen.db, [B])).error.code, "MEET_AGE_REQUIRED");
});

// ── 방장 도구 ──
test("방장 도구: 공지 고정 · 내보내기(사유 필수) · 풀기 · 말 막기 · 방 닫기 · 넘기기 · 부방장 · 소개 · 알림 줄", async () => {
  const { client, db } = fakeClient({ rpc: {
    kick_room_member: { data: "act-1", error: null },
    schedule_room_close: { data: "2026-12-13T00:00:00Z", error: null },
    update_room_info: { data: { masked: true, mask_kinds: ["link"] }, error: null },
    get_room_events: { data: [{ id: "e1", action: "kick", actor_nickname: "방장러너", target_nickname: "멤버러너", reason: "ad", created_at: "2026-12-06T00:00:00Z" }], error: null },
  } });
  assert.equal((await live.pinNotice(db, "c-abc", "m1")).ok, true);
  assert.deepEqual(rpcCall(client, "pin_room_notice").args, { p_room_id: "c-abc", p_message_id: "m1" });
  assert.equal((await live.kickMember(db, "c-abc", B, "bogus")).error.code, "KICK_REASON_REQUIRED");
  assert.deepEqual((await live.kickMember(db, "c-abc", B, "ad", "광고 3번")).data, { actionId: "act-1" });
  assert.deepEqual(rpcCall(client, "kick_room_member").args, { p_room_id: "c-abc", p_user: B, p_reason: "ad", p_note: "광고 3번" });
  assert.equal((await live.liftBan(db, "c-abc", B)).ok, true);
  assert.deepEqual(rpcCall(client, "lift_room_ban").args, { p_room_id: "c-abc", p_user: B });
  assert.equal((await live.muteMember(db, "c-abc", B, "2d")).ok, false);
  assert.equal((await live.muteMember(db, "c-abc", B, "1h")).ok, true);
  assert.deepEqual(rpcCall(client, "mute_room_member").args, { p_room_id: "c-abc", p_user: B, p_duration: "1h", p_reason: null });
  assert.deepEqual((await live.scheduleRoomClose(db, "c-abc")).data, { closeAt: "2026-12-13T00:00:00Z" });
  assert.deepEqual(rpcCall(client, "schedule_room_close").args, { p_room_id: "c-abc", p_cancel: false });
  assert.equal((await live.transferLeader(db, "c-abc", B)).ok, true);
  assert.deepEqual(rpcCall(client, "transfer_room_leader").args, { p_room_id: "c-abc", p_new_leader: B });
  assert.equal((await live.setCoLeader(db, "c-abc", B, true)).ok, true);
  assert.deepEqual(rpcCall(client, "set_room_co_leader").args, { p_room_id: "c-abc", p_user: B, p_on: true });
  assert.equal((await live.updateRoomInfo(db, "c-abc", { title: "x", description: "", rules: "" })).ok, false);
  assert.deepEqual((await live.updateRoomInfo(db, "c-abc", { title: "새 이름", description: "소개", rules: "규칙" })).data, { masked: true });
  const events = await live.getRoomEvents(db, "c-abc");
  assert.equal(events.data[0].targetNickname, "멤버러너");
  const notLeader = fakeClient({ rpc: { kick_room_member: serverFail("ROOM_MANAGER_REQUIRED", "방장 권한 필요") } });
  assert.equal((await live.kickMember(notLeader.db, "c-abc", B, "ad")).error.text, "방장·부방장만");
});

// ── 신고 · 차단 ──
test("신고: 톡 신고는 chat_reports 한 줄(사유 · 자세히), 같은 말 두 번이면 이미 신고함 · 사람 신고 · 방장 행동 신고 · 차단", async () => {
  const { client, db } = fakeClient({
    insert: { chat_reports: (row) => (row.message_id === "dup" ? { error: { message: "duplicate key", code: "23505" } } : { error: null }), blocks: { error: { message: "duplicate key", code: "23505" } } },
    rpc: { submit_report: { data: "r1", error: null }, report_room_action: { data: "r2", error: null } },
  });
  assert.equal((await live.reportMessage(db, ME, "m1", "")).ok, false);
  assert.equal((await live.reportMessage(db, ME, "m1", "광고·도배", "링크 3번")).ok, true);
  assert.deepEqual(client.calls.find((call) => call.insert === "chat_reports").row, { reporter_id: ME, message_id: "m1", reason: "광고·도배 · 링크 3번" });
  assert.equal((await live.reportMessage(db, ME, "dup", "욕설·비하")).error.text, "이미 신고함");
  assert.deepEqual((await live.reportUser(db, B, "사기·판매", "입금 요구")).data, { reportId: "r1" });
  assert.deepEqual(rpcCall(client, "submit_report").args, { next_target_type: "PROFILE", next_target_id: B, next_reason: "사기·판매", next_details: "입금 요구" });
  assert.deepEqual((await live.reportRoomAction(db, "act-1", "unfair_kick", "이유 없이")).data, { reportId: "r2" });
  assert.deepEqual(rpcCall(client, "report_room_action").args, { p_action_id: "act-1", p_reason: "unfair_kick", p_details: "이유 없이" });
  assert.equal((await live.blockUser(db, ME, ME)).ok, false);
  assert.equal((await live.blockUser(db, ME, B)).ok, true, "이미 차단이면 그대로 성공");
  assert.deepEqual(client.calls.filter((call) => call.insert === "blocks").at(-1).row, { blocker_id: ME, blocked_id: B });
});

// ── 제재 · 이의 신청 ──
test("제재: 지금 걸린 것 하나 · 이의 신청 했나 · 이의 신청 1번(제재·온도)", async () => {
  const now = new Date("2026-12-06T00:00:00Z");
  const { client, db } = fakeClient({
    from: {
      sanctions: { data: [{ id: "s0", stage: 1, reason: "old", ends_at: "2026-12-01T00:00:00Z", moderation_action_id: null }, { id: "s1", stage: 2, reason: "욕설·비하", ends_at: "2026-12-09T00:00:00Z", moderation_action_id: "ma1" }], error: null },
      appeals: { data: [{ id: "a1" }], error: null },
    },
    rpc: { appeal_sanction: { data: "ap1", error: null }, appeal_temp_change: serverFail("APPEAL_ALREADY_USED", "이의 신청 1번") },
  });
  const sanction = await live.getMySanction(db, ME, now);
  assert.deepEqual(sanction.data, { id: "s1", stage: 2, reason: "욕설·비하", endsAt: "2026-12-09T00:00:00Z", appealed: true });
  assert.deepEqual(fromCalls(client, "sanctions")[0].filters, [["eq", "user_id", ME], ["is", "lifted_at", null]]);
  assert.equal((await live.appealSanction(db, "s1", "짧음")).error.text, "10자 이상 적기");
  assert.deepEqual((await live.appealSanction(db, "s1", "제가 쓴 말은 욕설이 아니었어요")).data, { appealId: "ap1" });
  assert.deepEqual(rpcCall(client, "appeal_sanction").args, { p_sanction_id: "s1", p_body: "제가 쓴 말은 욕설이 아니었어요" });
  const used = await live.appealTempChange(db, 7, "그날 정모에 갔는데 노쇼로 됐어요");
  assert.equal(used.error.text, "이의 신청 1번만");
  assert.deepEqual(rpcCall(client, "appeal_temp_change").args, { p_ledger_id: 7, p_body: "그날 정모에 갔는데 노쇼로 됐어요" });
  const none = fakeClient({ from: { sanctions: { data: [], error: null } } });
  assert.equal((await live.getMySanction(none.db, ME, now)).data, null);
});

test("창구: 네트워크가 끊겨 던져도 오류 한 줄로(화면이 멈추지 않게)", async () => {
  const client = { rpc() { throw new TypeError("Failed to fetch"); }, from() { throw new TypeError("Failed to fetch"); }, channel() {}, removeChannel() {} };
  const db = liveDbFromClient(client);
  const sent = await live.sendChat(db, "c-abc", "안녕");
  assert.equal(sent.error.code, "NETWORK");
  assert.equal(sent.error.text, "연결 끊김 · 다시 시도");
  assert.equal((await live.listRooms(db)).error.code, "NETWORK");
  assert.equal((await live.reportMessage(db, ME, "m1", "욕설·비하")).error.code, "NETWORK");
});

// ── 화면 모양으로 ──
test("화면 변환: 정모 카드(한국 시각·주말·초보 환영·장소 종류) · 방 · 대화(날짜 줄·가림·이모티콘·방 알림) · 온도 줄", () => {
  const now = new Date("2026-12-06T00:00:00Z"); // 한국 12/6 일 09:00
  const meet = view.toMeetView({ id: "u1", hostId: B, roomId: "c-abc", placeId: "p1", regionCode: "서울 마포구", title: "토요일 10K", description: "", startsAt: "2026-12-11T22:00:00Z", distanceM: 10000, paceLabel: "6:00", beginnerWelcome: true, capacity: 15, goingCount: 2, status: "recruiting", masked: false, attendanceCheckedAt: null, place: { id: "p1", name: "망원한강공원", category: "riverside", lat: 37.55, lon: 126.9, regionCode: "서울 마포구" }, hostNickname: "연남새벽", hostTemp: 38.4, mine: "going" }, now);
  assert.deepEqual([meet.month, meet.day, meet.weekday, meet.time, meet.diff], [12, 12, "토", "07:00", 6]);
  assert.deepEqual(meet.tags, ["주말", "초보 환영"]);
  assert.equal(meet.livePlace.kind, "강변");
  assert.equal(meet.livePlace.lng, 126.9);
  assert.equal(meet.recruiting, true, "3명 전이면 모집 중");
  assert.equal(meet.city, "마포구");
  assert.equal(meet.km, 10);

  const room = view.toRoomView({ id: "o-seoul", title: "로봄 서울 러너", kind: "official", isOfficial: true, status: "paused", ownerId: null, sido: "서울", regionCode: null, description: "서울 공식 동네방", rules: "", memberCount: 1, recruitDeadline: null, closeAt: null, pinnedMessageId: null, createdAt: null });
  assert.deepEqual([room.type, room.area, room.host, room.official, room.last.text], ["지역", "서울 전체", "로봄 운영팀", true, "3명 모이면 대화 시작"]);

  const names = new Map([[ME, "나"], [B, "멤버러너"]]);
  const items = view.toChatItems([
    { id: "m1", roomId: "c-abc", senderId: B, body: "어제 말", stickerId: null, masked: false, maskKinds: [], createdAt: "2026-12-05T03:00:00Z" },
    { id: "m2", roomId: "c-abc", senderId: B, body: "번호 (가림) 로 연락", stickerId: null, masked: true, maskKinds: ["phone"], createdAt: "2026-12-05T23:30:00Z" },
    { id: "m3", roomId: "c-abc", senderId: ME, body: "[이모티콘] 화이팅", stickerId: "shoe-01", masked: false, maskKinds: [], createdAt: "2026-12-05T23:31:00Z" },
  ], names, [{ id: "e1", action: "kick", actorNickname: "나", targetNickname: "광고러너", reason: "ad", createdAt: "2026-12-05T23:40:00Z" }], now);
  assert.deepEqual(items.map((item) => item.k), ["date", "msg", "date", "msg", "sticker", "sys"]);
  assert.equal(items[0].text, "어제 · 12월 5일 토요일");
  assert.equal(items[2].text, "오늘 · 12월 6일 일요일");
  assert.deepEqual(items[3].parts, [{ t: "text", v: "번호 " }, { t: "mask", kind: "phone", label: "전화번호 가림" }, { t: "text", v: " 로 연락" }]);
  assert.deepEqual(items[3].masks, ["phone"]);
  assert.equal(items[3].time, "오전 8:30");
  assert.deepEqual([items[4].set, items[4].n, items[4].who], ["shoe", 1, "나"]);
  assert.equal(items[5].text, "나님이 광고러너님을 내보냈어요");
  assert.equal(items[5].leaderNote, "사유 광고");
  assert.deepEqual(view.serverMaskParts("(가림) 와 (가림)", ["email", "messenger"]).map((part) => part.t === "mask" ? part.label : part.v), ["연락처 가림", " 와 ", "연락처 가림"]);
  assert.deepEqual(view.toTempLines([{ id: 1, delta: 0.2, reason: "meetup_attend", label: "정모 참석", note: null, dayKey: "2026-12-05", createdAt: "", appealable: false }])[0], { id: 1, date: "2026-12-05", label: "정모 참석", note: undefined, applied: 0.2, appealable: false });
  assert.equal(view.colorOf("연남새벽"), view.colorOf("연남새벽"));
});

test("소통 규칙 동의는 해 없는 한 번 더: 서버가 이미 남겼거나 실패해도 방 들어가기는 계속", async () => {
  const { client, db } = fakeClient({ rpc: { record_user_consent: { data: null, error: { message: "account is not writable" } }, join_room: { data: { room_id: "o-seoul", status: "open", member_count: 4 }, error: null } } });
  const joined = await live.joinRoom(db, "o-seoul", true);
  assert.equal(joined.ok, true);
  assert.deepEqual(client.calls.map((call) => call.rpc), ["record_user_consent", "join_room"]);
  const crew = fakeClient({ rpc: { record_user_consent: { data: null, error: { message: "duplicate" } }, create_crew_room: { data: { room_id: "c-x", status: "recruiting" }, error: null } } });
  assert.equal((await live.createCrewRoom(crew.db, { title: "망원 새벽런", rulesAgreed: true })).ok, true);
});

test("정모 장소: 로봄 장소 id(source_ref)로 서버 장소 찾기 · 없으면 null · 장소 추가 요청", async () => {
  const { client, db } = fakeClient({
    from: { meet_places: (q) => ({ data: q.filters.some(([, , value]) => value === "mangwon-hangang") ? [{ id: "p1", name: "망원한강공원", category: "riverside", lat: 37.55, lon: 126.9, region_code: "서울 마포구" }] : [], error: null }) },
    rpc: { request_meet_place: { data: "req-1", error: null } },
  });
  assert.equal((await live.resolvePlace(db, "mangwon-hangang")).data.id, "p1");
  assert.deepEqual(fromCalls(client, "meet_places")[0].filters, [["eq", "source", "robom"], ["eq", "source_ref", "mangwon-hangang"], ["eq", "status", "ACTIVE"]]);
  assert.equal((await live.resolvePlace(db, "nowhere")).data, null);
  const base = { name: " 성미산 둘레길 ", kind: "둘레길", lat: 37.567, lon: 126.91, regionCode: "서울 마포구", note: "입구 공영주차장 앞" };
  assert.equal((await live.requestMeetPlace(db, { ...base, name: "a" })).error.text, "장소 이름 2~60자");
  assert.equal((await live.requestMeetPlace(db, { ...base, kind: "아파트" })).error.code, "PLACE_CATEGORY_NOT_ALLOWED");
  assert.equal((await live.requestMeetPlace(db, { ...base, sourceUrl: "http://map.naver.com/x" })).error.text, "지도 링크 https 만");
  assert.equal((await live.requestMeetPlace(db, { ...base, lat: 10 })).error.text, "위치 확인");
  assert.equal(client.calls.filter((call) => call.rpc).length, 0, "검사에서 막히면 서버를 안 부름");
  assert.deepEqual((await live.requestMeetPlace(db, { ...base, sourceUrl: "https://map.naver.com/p/entry/place/123" })).data, { requestId: "req-1" });
  assert.deepEqual(rpcCall(client, "request_meet_place").args, { p_name: "성미산 둘레길", p_category: "trail", p_lat: 37.567, p_lon: 126.91, p_region_code: "서울 마포구", p_note: "입구 공영주차장 앞", p_source_url: "https://map.naver.com/p/entry/place/123" });
  for (const [kind, category] of [["언덕", "hill"], ["해변", "beach"], ["실내", "indoor"]]) assert.equal(live.PLACE_KIND_CATEGORY[kind], category);
  const contact = fakeClient({ rpc: { request_meet_place: serverFail("PLACE_REQUEST_CONTACT", "연락처·링크·주소 없이") } });
  assert.equal((await live.requestMeetPlace(contact.db, base)).error.text, "연락처·링크·주소 없이");
  const limit = fakeClient({ rpc: { request_meet_place: serverFail("PLACE_REQUEST_LIMIT", "장소 요청 한도") } });
  assert.equal((await live.requestMeetPlace(limit.db, base)).error.text, "장소 요청 한도");
  assert.deepEqual(["hill", "beach", "indoor"].map(view.placeKindOf), ["언덕", "해변", "실내"]);
});

test("안 읽은 수: 방마다 마지막 읽은 뒤 남의 말(99까지), 읽은 적 없으면 전부", async () => {
  const { client, db } = fakeClient({ from: { chat_messages: (q) => ({ data: Array.from({ length: q.filters.some(([, col]) => col === "created_at") ? 2 : 5 }, (_, i) => ({ id: `m${i}` })), error: null }) } });
  const counts = await live.listUnreadCounts(db, ME, [{ id: "c-a", lastReadAt: "2026-12-06T00:00:00Z" }, { id: "c-b", lastReadAt: null }]);
  assert.deepEqual([...counts], [["c-a", 2], ["c-b", 5]]);
  const first = fromCalls(client, "chat_messages")[0];
  assert.deepEqual(first.filters, [["eq", "room_id", "c-a"], ["eq", "status", "ACTIVE"], ["neq", "sender_id", ME], ["gt", "created_at", "2026-12-06T00:00:00Z"]]);
  assert.equal(first.limit, 99);
});

test("지난 정모: 연 사람은 30시간 안 출석 확인, 출석 확인 뒤 72시간 안 함께 뛴 사람 칭찬(이미 칭찬한 사람 표시)", async () => {
  const now = new Date("2026-12-06T12:00:00Z");
  const C = "00000000-0000-4000-8000-0000000000c1";
  const { db } = fakeClient({
    from: {
      meetup_members: (q) => (q.filters.some(([, col]) => col === "user_id")
        ? { data: [{ meetup_id: "host1", status: "going" }, { meetup_id: "done1", status: "attended" }, { meetup_id: "later", status: "going" }], error: null }
        : { data: q.filters[0][2] === "done1" ? [{ user_id: ME, is_host: false, status: "attended" }, { user_id: B, is_host: true, status: "attended" }, { user_id: C, is_host: false, status: "attended" }] : [{ user_id: ME, is_host: true, status: "going" }, { user_id: B, is_host: false, status: "going" }], error: null }),
      meetups: { data: [
        meetupRow("host1", { host_id: ME, starts_at: "2026-12-06T02:00:00Z" }),
        meetupRow("done1", { status: "completed", starts_at: "2026-12-05T00:00:00Z", attendance_checked_at: "2026-12-05T03:00:00Z" }),
        meetupRow("later", { starts_at: "2026-12-07T00:00:00Z" }),
      ], error: null },
      meet_places: { data: [], error: null },
      profiles: { data: [], error: null },
      meetup_praises: { data: [{ meetup_id: "done1", receiver_id: B }], error: null },
    },
  });
  const result = await live.listRecentMeetups(db, ME, now);
  assert.deepEqual(result.data.map((meetup) => [meetup.id, meetup.needsAttendance, meetup.canPraise]), [["host1", true, false], ["done1", false, true]]);
  assert.deepEqual(result.data[1].praisedIds, [B]);
  const none = fakeClient({ from: { meetup_members: { data: [], error: null } } });
  assert.deepEqual((await live.listRecentMeetups(none.db, ME, now)).data, []);
});

test("한도 null = 무제한(프리미엄 §15-20): 숫자를 지어내지 않고 무제한으로", () => {
  const premium = live.parseEligibility({ limits: { crew_rooms_owned: { used: 4, limit: null }, chat_rooms: { used: 12, limit: null } } });
  assert.deepEqual([premium.limits.crewRoomsOwned, premium.limits.chatRooms], [{ used: 4, limit: null }, { used: 12, limit: null }]);
  assert.equal(live.atLimit(12, null), false);
  assert.equal(live.atLimit(3, 3), true);
  assert.equal(live.limitText(12, null), "12 · 무제한");
  assert.equal(live.limitText(2, 3), "2/3");
  const paid = live.parseEligibility({ limits: { crew_rooms_owned: { used: 2, limit: 5 }, chat_rooms: { used: 12, limit: 30 }, meetups_hosting: { used: 1, limit: 7 }, place_requests_pending: { used: 0, limit: 5 } } });
  assert.deepEqual(paid.limits, { crewRoomsOwned: { used: 2, limit: 5 }, chatRooms: { used: 12, limit: 30 }, meetupsHosting: { used: 1, limit: 7 }, placeRequestsPending: { used: 0, limit: 5 } }, "숫자는 서버 것만");
  assert.equal(live.parseEligibility({ limits: { chat_rooms: { used: 1 } } }).limits.chatRooms.limit, null, "한도 칸 없으면 지어내지 않음");
  assert.equal(toLiveError({ message: "MEETUP_HOST_LIMIT", code: "P0001", hint: "여는 정모 7개까지" }).text, "여는 정모 7개까지", "한도 숫자는 서버 hint");
});
