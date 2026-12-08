// v24_meet_admin 화면 자료 단위 시험: 알림 · 톡방 정보 편집 · 내보낸 사람 · 방장 활동 기록 · 운영 화면(lib/live/admin) · 알림 한 줄(notify).
// 가짜 Supabase 클라이언트로 ① 부르는 서버 이름·인자 ② 줄 → 화면 모양 ③ 서버 오류 → 명사형 한 줄 을 본다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const live = await import("../lib/live/api.ts");
const admin = await import("../lib/live/admin.ts");
const notify = await import("../lib/live/notify.ts");
const { liveDbFromClient } = await import("../lib/live/db.ts");

function fakeClient({ rpc = {}, from = {} } = {}) {
  const calls = [];
  const answer = (handler, input, fallback) => Promise.resolve(typeof handler === "function" ? handler(input) : handler ?? fallback);
  const client = {
    calls,
    rpc(fn, args) { calls.push({ rpc: fn, args }); return answer(rpc[fn], args, { data: null, error: null }); },
    from(table) {
      const q = { table, select: null, filters: [], order: null, limit: null };
      const builder = {
        then(resolve, reject) { calls.push({ from: table, ...q }); return answer(from[table], q, { data: [], error: null }).then(resolve, reject); },
        order(col, options) { q.order = [col, options.ascending]; return builder; },
        limit(count) { q.limit = count; return builder; },
      };
      for (const op of ["eq", "neq", "in", "gt", "gte", "lt", "lte", "is", "like"]) builder[op] = (col, value) => { q.filters.push([op, col, value]); return builder; };
      return { select(columns) { q.select = columns; return builder; }, insert() { return Promise.resolve({ error: null }); } };
    },
    channel() { return { on() { return this; }, subscribe() { return this; } }; },
    removeChannel() { return Promise.resolve("ok"); },
  };
  return { client, db: liveDbFromClient(client) };
}
const rpcCall = (client, name) => client.calls.find((call) => call.rpc === name);
const serverFail = (code, hint = "") => ({ data: null, error: { message: code, code: "P0001", hint } });

test("알림: 목록 · 안 읽은 수 · 읽음(하나 · 모두)", async () => {
  const { client, db } = fakeClient({ rpc: {
    list_my_notifications: { data: [{ id: 9, kind: "room_member_joined", ref_id: "c-room", payload: { title: "망원 새벽 크루", nickname: "한결", members: 4 }, created_at: "2026-12-06T10:00:00Z", read_at: null }], error: null },
    count_my_unread_notifications: { data: 3, error: null },
    mark_meet_notifications_read: { data: 1, error: null },
    mark_all_meet_notifications_read: { data: 2, error: null },
  } });
  const list = await live.listNotifications(db, { limit: 5, before: 20 });
  assert.deepEqual(rpcCall(client, "list_my_notifications").args, { p_limit: 5, p_before: 20 });
  assert.deepEqual(list.data[0], { id: 9, kind: "room_member_joined", refId: "c-room", payload: { title: "망원 새벽 크루", nickname: "한결", members: 4 }, createdAt: "2026-12-06T10:00:00Z", readAt: null });
  assert.equal((await live.countUnreadNotifications(db)).data, 3);
  assert.deepEqual(await live.markNotificationsRead(db, []), { ok: true, data: 0 }, "빈 목록은 서버를 안 부름");
  assert.equal((await live.markNotificationsRead(db, [9])).data, 1);
  assert.deepEqual(rpcCall(client, "mark_meet_notifications_read").args, { p_ids: [9] });
  assert.equal((await live.markAllNotificationsRead(db)).data, 2);
});

test("알림 한 줄: 종류마다 명사형 제목 · 갈 곳 · 묶음", () => {
  const now = Date.parse("2026-12-06T12:00:00Z"); // 한국 21:00
  const item = (kind, payload, ref = "c-room") => ({ id: 1, kind, refId: ref, payload, createdAt: "2026-12-06T11:00:00Z", readAt: null });
  const reminder = notify.notificationView(item("meetup_reminder", { title: "토요 새벽런", starts_at: "2026-12-06T22:00:00Z", place: "망원한강공원" }, "u-1"), now);
  assert.equal(reminder.title, "정모 · 내일 오전 7:00");
  assert.equal(reminder.sub, "토요 새벽런 · 망원한강공원");
  assert.equal(reminder.group, "meet");
  assert.equal(notify.notificationView(item("room_member_joined", { title: "망원 새벽 크루", nickname: "한결", members: 4 }), now).title, "새 멤버 · 한결님");
  assert.equal(notify.notificationView(item("room_opened", { title: "망원 새벽 크루" }), now).href, "/meet/chat/room/?room=c-room");
  assert.equal(notify.notificationView(item("room_recruit_expiring", { title: "합정 저녁런", close_at: "2026-12-08T03:00:00Z", members: 2 }), now).sub, "합정 저녁런 · 모집 2/3명");
  assert.equal(notify.notificationView(item("sanction", { stage: 2, ends_at: "2026-12-09T12:00:00Z" }), now).title, "이용 제한 · 3일");
  assert.equal(notify.notificationView(item("appeal_result", { accepted: true, kind: "temp" }), now).sub, "러닝 온도 되돌림");
  assert.equal(notify.notificationView(item("place_request_result", { approved: false, name: "우리 집 앞", reason: "공공장소 아님" }), now).sub, "공공장소 아님");
  assert.equal(notify.notificationView(item("room_kicked", { title: "방", action_id: "a-1" }), now).href, "/meet/chat/?report=a-1");
  assert.equal(notify.notificationView(item("meetup_at_risk", { title: "정모", going: 2, cancel_at: "2026-12-07T00:00:00Z" }, "u-1"), now).title, "정모 취소 예고 · 2/3명");
  assert.equal(notify.notificationView(item("nope", {}), now).title, "알림");
  assert.equal(notify.agoWordOf("2026-12-06T11:58:30Z", now), "1분 전");
  assert.equal(notify.agoWordOf("2026-12-06T09:00:00Z", now), "3시간 전");
  assert.equal(notify.agoWordOf("2026-12-05T09:00:00Z", now), "어제");
  assert.equal(notify.agoWordOf("2026-12-01T09:00:00Z", now), "12월 1일");
});

test("톡방 정보 편집: 서버와 같은 검사 · 인자 · 가림 결과", async () => {
  const base = { title: "망원 새벽 크루", description: "토요일 새벽", regionCode: "서울 마포구", paceLabel: "6:30", rules: ["정모 10분 전 도착", "  ", "사진은 동의 뒤"] };
  assert.equal(live.roomSettingsProblem({ ...base, title: "망" }), "방 이름 2~30자");
  assert.equal(live.roomSettingsProblem({ ...base, paceLabel: "6:3" }), "페이스 확인");
  assert.equal(live.roomSettingsProblem({ ...base, rules: ["a", "b", "c", "d"] }), "규칙 3줄까지");
  assert.equal(live.roomSettingsProblem({ ...base, rules: ["가".repeat(41)] }), "규칙 줄마다 40자");
  assert.equal(live.roomSettingsProblem(base), null);
  const { client, db } = fakeClient({ rpc: { update_room_settings: { data: { changed: ["소개", "규칙"], masked: true, mask_kinds: ["phone"] }, error: null } } });
  const saved = await live.updateRoomSettings(db, "c-room", base);
  assert.deepEqual(saved, { ok: true, data: { changed: ["소개", "규칙"], masked: true, maskKinds: ["phone"] } });
  assert.deepEqual(rpcCall(client, "update_room_settings").args, { p_room_id: "c-room", p_title: "망원 새벽 크루", p_description: "토요일 새벽", p_region_code: "서울 마포구", p_pace_label: "6:30", p_rules: ["정모 10분 전 도착", "사진은 동의 뒤"] });
  const { db: denied } = fakeClient({ rpc: { update_room_settings: serverFail("ROOM_LEADER_REQUIRED", "방장 권한 필요") } });
  assert.equal((await live.updateRoomSettings(denied, "c-room", base)).error.text, "방장만");
  assert.deepEqual(live.ruleLines("하나\n\n 둘 \n셋\n넷"), ["하나", "둘", "셋"]);
});

test("내보낸 사람 · 방장 활동 기록: 줄 → 화면 모양", async () => {
  const { client, db } = fakeClient({ rpc: {
    list_room_bans: { data: [{ user_id: "u1", nickname: "러닝마켓", reason: "ad", banned_by_nickname: "망원새벽", banned_by_role: "leader", created_at: "2026-12-05T12:10:00Z", lifted_at: null, lifted_by_nickname: null }], error: null },
    get_room_action_log: { data: [{ id: "a1", action: "kick", actor_nickname: "망원새벽", actor_role: "leader", target_nickname: "러닝마켓", reason: null, detail: null, created_at: "2026-12-05T12:10:00Z", reportable: true, reported: false }], error: null },
  } });
  assert.deepEqual((await live.listRoomBans(db, "c-room")).data[0], { userId: "u1", nickname: "러닝마켓", reason: "ad", bannedBy: "망원새벽", bannedByRole: "leader", createdAt: "2026-12-05T12:10:00Z", liftedAt: null, liftedBy: null });
  const log = await live.getRoomActionLog(db, "c-room", { limit: 10 });
  assert.deepEqual(rpcCall(client, "get_room_action_log").args, { p_room_id: "c-room", p_limit: 10, p_before: null });
  assert.equal(log.data[0].reportable, true);
  assert.equal(log.data[0].reason, null);
  const { db: member } = fakeClient({ rpc: { list_room_bans: serverFail("ROOM_MANAGER_REQUIRED", "방장·부방장만") } });
  assert.equal((await live.listRoomBans(member, "c-room")).error.code, "ROOM_MANAGER_REQUIRED");
});

test("운영 화면: 관리자 확인 · 장소 요청 승인(좌표 검사)·거절(사유 필수) · 신고 결정 · 한도 · 스위치", async () => {
  const { client, db } = fakeClient({
    rpc: {
      is_admin: { data: true, error: null },
      admin_list_place_requests: { data: [{ id: "r1", name: "성미산 둘레길", category: "trail", lat: 37.5663, lon: 126.9104, region_code: "서울 마포구", note: "정문", source_url: null, status: "PENDING", user_id: "u1", nickname: "피리", user_pending: 1, created_at: "2026-12-06T12:00:00Z", decided_at: null, decision_note: null }], error: null },
      admin_approve_place_request: { data: "p1", error: null },
      admin_decide_report: { data: { decision: "ACTIONED", sanction_id: "s1", temp_delta: -2 }, error: null },
    },
    from: {
      plan_limits: { data: [{ key: "chat_rooms", label: "톡방 참여", free_limit: 3, pass_limit: null }], error: null },
      feature_flags: { data: [{ key: "crew.create_conditions", enabled: false }, { key: "meet.create_min_temp", enabled: true }], error: null },
    },
  });
  assert.equal(await admin.checkAdmin(db), true);
  const { db: nope } = fakeClient({ rpc: { is_admin: { data: false, error: null } } });
  assert.equal(await admin.checkAdmin(nope), false);
  const { db: broken } = fakeClient({ rpc: { is_admin: { data: null, error: { message: "network", code: "NETWORK" } } } });
  assert.equal(await admin.checkAdmin(broken), false, "오류면 아니오");
  const requests = await admin.listPlaceRequests(db);
  assert.equal(requests.data[0].lon, 126.9104);
  assert.deepEqual(rpcCall(client, "admin_list_place_requests").args, { p_status: "PENDING", p_limit: 100 });
  assert.equal((await admin.approvePlaceRequest(db, "r1", { name: "성미산 둘레길", category: "trail", lat: 40, lon: 126.9 })).error.text, "좌표 확인 · 위도 33~39 · 경도 124~132");
  assert.deepEqual(await admin.approvePlaceRequest(db, "r1", { name: " 성미산 둘레길 ", category: "trail", lat: 37.567, lon: 126.911 }), { ok: true, data: { placeId: "p1" } });
  assert.deepEqual(rpcCall(client, "admin_approve_place_request").args, { p_request_id: "r1", p_name: "성미산 둘레길", p_category: "trail", p_lat: 37.567, p_lon: 126.911, p_note: null });
  assert.equal((await admin.rejectPlaceRequest(db, "r1", " ")).error.code, "REASON_REQUIRED");
  assert.equal((await admin.decideReport(db, { targetType: "CHAT", targetId: "m1", confirm: true })).error.text, "확정 세기 선택");
  const decided = await admin.decideReport(db, { targetType: "PROFILE", targetId: "u2", confirm: true, severity: "heavy", stage: 1, revokeLeader: false });
  assert.deepEqual(decided.data, { decision: "ACTIONED", sanctionId: "s1", newLeader: null });
  assert.deepEqual(rpcCall(client, "admin_decide_report").args, { p_target_type: "PROFILE", p_target_id: "u2", p_confirm: true, p_severity: "heavy", p_stage: 1, p_note: null, p_revoke_leader: false });
  assert.deepEqual((await admin.listPlanLimits(db)).data, [{ key: "chat_rooms", label: "톡방 참여", free: 3, pass: null }], "null = 무제한 그대로");
  assert.equal((await admin.setPlanLimit(db, "chat_rooms", -1, 30)).error.text, "0~10000 또는 무제한");
  assert.deepEqual((await admin.listMeetFlags(db)).data, { "crew.create_conditions": false, "meet.create_min_temp": true });
  assert.equal((await admin.setMeetFlag(db, "nope", true)).ok, false);
  const { db: notAdmin } = fakeClient({ rpc: { admin_report_queue: { data: null, error: { message: "ADMIN_REQUIRED", code: "42501" } } } });
  assert.equal((await admin.listReports(notAdmin)).error.text, "운영자만");
});
