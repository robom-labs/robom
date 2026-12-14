// 8 모임·톡방 1차 — 톡방 목록 자료(lib/live/chat-list.ts) 단위 시험. 빌드 없이 .ts 를 바로 불러온다.
// ① "방이 열리는 최소 인원" 계산이 서버 runningbom_private.room_min_members() 와 같은지(스위치 이름 · 기본 3 · 1~3 범위를 migration 에서 읽어 봄)
// ② 스위치를 못 읽으면 옛 3명(지어낸 숫자 금지) ③ list_room_groups → 내 방 안 읽은 수 · 마지막 말 ④ 목록 시각 · "나" · 이모티콘.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const list = await import("../lib/live/chat-list.ts");
const { LIVE_TABLE } = await import("../lib/live/api.ts");
const { toLiveError } = await import("../lib/live/errors.ts");
const { toRoomView } = await import("../lib/live/view.ts");

const MIGRATIONS = fileURLToPath(new URL("../../supabase/migrations/", import.meta.url));
const SQL = readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(MIGRATIONS + f, "utf8")).join("\n");

test("최소 인원: 서버 room_min_members() 와 같은 스위치 · 같은 계산", () => {
  const at = SQL.lastIndexOf("create or replace function runningbom_private.room_min_members()");
  assert.ok(at > 0, "migration 에 room_min_members() 있음");
  const body = SQL.slice(at, SQL.indexOf("$$;", at));
  assert.ok(body.includes(`x.key = '${list.ROOM_MIN_FLAG}'`), "스위치 이름 같음");
  assert.match(body, /least\(3, greatest\(1,/, "1~3 으로 자름");
  assert.match(body, /else 3 end/, "꺼짐 = 옛 3명");
  assert.equal(list.ROOM_MIN_OLD, 3);
  // 스위치 줄이 migration 에 기본 꺼짐으로 들어 있다(운영에서 켜기 전에는 화면도 3명).
  assert.match(SQL, /\('meet\.room_min_members', false,/);
  const cases = [
    [null, 3], [{ enabled: false, payload: { min: 1 } }, 3], [{ enabled: "true", payload: { min: 1 } }, 3],
    [{ enabled: true, payload: { min: 1 } }, 1], [{ enabled: true, payload: { min: "2" } }, 2], [{ enabled: true, payload: { min: 3 } }, 3],
    [{ enabled: true, payload: { min: 7 } }, 3], [{ enabled: true, payload: { min: 0 } }, 1], [{ enabled: true, payload: { min: 100 } }, 1],
    [{ enabled: true, payload: { min: 1.5 } }, 1], [{ enabled: true, payload: { min: "x" } }, 1], [{ enabled: true, payload: {} }, 1], [{ enabled: true, payload: null }, 1],
  ];
  for (const [row, want] of cases) assert.equal(list.roomMinOf(row), want, JSON.stringify(row));
});

test("최소 인원 읽기: feature_flags 한 줄(누구나 읽기) · 못 읽으면 3명", async () => {
  const seen = [];
  const db = (answer) => ({ async query(table, spec) { seen.push({ table, spec }); if (answer instanceof Error) throw answer; return answer; } });
  assert.equal(await list.getRoomMin(db({ data: [{ key: list.ROOM_MIN_FLAG, enabled: true, payload: { min: 1 } }], error: null })), 1);
  assert.equal(seen[0].table, LIVE_TABLE.featureFlags);
  assert.equal(LIVE_TABLE.featureFlags, "feature_flags");
  assert.deepEqual(seen[0].spec.filters, [{ col: "key", op: "eq", value: list.ROOM_MIN_FLAG }]);
  assert.equal(await list.getRoomMin(db({ data: [{ key: list.ROOM_MIN_FLAG, enabled: false, payload: { min: 1 } }], error: null })), 3);
  assert.equal(await list.getRoomMin(db({ data: [], error: null })), 3, "줄 없음 = 옛 3명");
  assert.equal(await list.getRoomMin(db({ data: null, error: { message: "permission denied" } })), 3, "못 읽음 = 옛 3명");
  assert.equal(await list.getRoomMin(db(new Error("Failed to fetch"))), 3, "끊김 = 옛 3명");
});

test("목록 자료: list_room_groups → 내 방만 안 읽은 수 · 마지막 말", () => {
  const line = (roomId, joined, unread, last) => ({ group: "mine", roomId, title: roomId, roomType: "crew", status: "open", memberCount: 3, joined, unread, last });
  const groups = {
    mine: [line("c-a", true, 4, { body: "장갑 챙길게요", sender: "연남토끼", at: "2026-12-11T00:10:00Z" }), line("c-b", true, 0, null)],
    dong: [line("d-x", false, null, null), line("c-a", true, 9, { body: "다른 줄", sender: "x", at: "2026-12-11T00:00:00Z" })],
    meetup_race: [], topic: [],
  };
  const reads = list.roomReads(groups);
  assert.deepEqual([...reads.unread], [["c-a", 4], ["c-b", 0]], "들어간 방만 · 먼저 온 줄");
  assert.deepEqual([...reads.last.keys()], ["c-a"]);
  assert.equal(reads.last.get("c-a").body, "장갑 챙길게요");
});

test("목록 한 줄: 카톡처럼 시각 · 내가 보낸 말은 나 · 이모티콘", () => {
  const now = new Date("2026-12-11T03:00:00Z"); // 한국 12월 11일(금) 낮 12시
  assert.equal(list.listTime("2026-12-10T22:05:00Z", now), "오전 7:05", "오늘(한국 시각)");
  assert.equal(list.listTime("2026-12-11T05:30:00Z", now), "오후 2:30");
  assert.equal(list.listTime("2026-12-10T05:00:00Z", now), "어제");
  assert.equal(list.listTime("2026-12-07T05:00:00Z", now), "월");
  assert.equal(list.listTime("2026-12-01T05:00:00Z", now), "12월 1일");
  assert.equal(list.listTime("엉터리", now), "");
  assert.deepEqual(list.lastLine({ body: "곧 출발", sender: "새벽러너", at: "2026-12-11T02:00:00Z" }, "새벽러너", now), { who: "나", text: "곧 출발", time: "오전 11:00" });
  assert.deepEqual(list.lastLine({ body: "", sender: "연남토끼", at: "2026-12-11T02:00:00Z" }, "새벽러너", now), { who: "연남토끼", text: "이모티콘", time: "오전 11:00" });
  assert.equal(list.lastLine({ body: "안내", sender: null, at: "2026-12-11T02:00:00Z" }, null, now).who, "");
});

test("방 글은 서버 값을 따른다: 기본 문구 · 오류 한 줄에 숫자를 박지 않음", () => {
  const room = { id: "c-a", title: "망원 새벽", kind: "crew", isOfficial: false, status: "recruiting", ownerId: null, sido: "서울", regionCode: "서울 마포구", description: "", rules: "", memberCount: 1, recruitDeadline: null, closeAt: null, pinnedMessageId: null, createdAt: "2026-12-11T00:00:00Z" };
  assert.equal(toRoomView(room).last.text, "모집 중 · 3명이면 열림", "모르면 옛 3명");
  assert.equal(toRoomView(room, { roomMin: 2 }).last.text, "모집 중 · 2명이면 열림");
  assert.equal(toRoomView({ ...room, status: "paused" }, { roomMin: 1 }).last.text, "1명 모이면 대화 시작");
  // 서버 hint(그때 스위치 값으로 만든 글)를 먼저, 없으면 숫자 없는 한 줄.
  assert.equal(toLiveError({ message: "ROOM_NEEDS_3", hint: "2명 이상 방만 대화", code: "P0001" }).text, "2명 이상 방만 대화");
  assert.equal(toLiveError({ message: "ROOM_NOT_OPEN", code: "P0001" }).text, "인원이 모이면 대화 시작");
  assert.equal(toLiveError({ message: "SOLO_RATE_LIMIT", hint: "혼자인 방은 1분에 3개까지", code: "P0001" }).text, "혼자인 방은 1분에 3개까지");
});
