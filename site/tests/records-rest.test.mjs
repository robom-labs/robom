// [오늘은 쉬기](lib/records/rest.ts) 시험: 이 기기 쉬는 날 저장 · 로그인 뒤 한 번 보내기 · 이어 간 주 입력 · 버튼 자리.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const R = await import("../lib/records/rest.ts");
const { LIVE_RPC } = await import("../lib/live/api.ts");
const { restDates } = await import("../lib/live/sync-v2.ts");
// 켜짐(시행일 뒤) = 옛 그대로. 기본값(꺼짐)은 맨 아래 "스위치" 시험이 봐요.
const ON = () => true;

const TODAY = "2026-12-11"; // 금요일(주: 12/6 일 ~ 12/12 토)
const memStore = () => {
  const data = new Map();
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
};
const day = (date, rest, rev = 1) => ({ date, rest, rev, updatedAt: 0, serverAt: "", canRevert: false });

test("이 기기 쉬는 날: 날짜만 · 겹침 없음 · 틀린 값 버림 · 저장 실패는 false", () => {
  let rest = R.addRest(R.emptyRest(), TODAY);
  rest = R.addRest(rest, TODAY);
  rest = R.addRest(rest, "2026-12-09");
  rest = R.addRest(rest, "어제");
  assert.deepEqual(rest, { v: 1, dates: ["2026-12-09", TODAY], pushed: [] });
  const store = memStore();
  assert.equal(R.writeRest(rest, store), true);
  assert.deepEqual(Object.keys(JSON.parse(store.data.get(R.REST_STORAGE_KEY))).sort(), ["dates", "pushed", "v"], "날짜 말고 다른 것은 안 둠");
  assert.deepEqual(R.readRest(store), rest);
  assert.deepEqual(R.dropRest(rest, TODAY).dates, ["2026-12-09"]);
  assert.deepEqual(R.parseRest("{bad"), R.emptyRest());
  assert.deepEqual(R.parseRest(JSON.stringify({ v: 1, dates: [TODAY, 3, "x"], pushed: [TODAY, "2026-01-01"] })), { v: 1, dates: [TODAY], pushed: [TODAY] }, "pushed 는 dates 안의 날만");
  assert.equal(R.writeRest(rest, { getItem: () => null, setItem: () => { throw new Error("full"); } }), false);
  assert.equal(R.writeRest(rest, null), false);
});

test("안 보낸 날 · 보낸 표시 · 다시 쉬면 다시 보냄", () => {
  let rest = R.addRest(R.addRest(R.emptyRest(), "2026-12-09"), TODAY);
  assert.deepEqual(R.unpushedRest(rest), ["2026-12-09", TODAY]);
  rest = R.markRestPushed(rest, ["2026-12-09", "2026-01-01"]);
  assert.deepEqual(rest.pushed, ["2026-12-09"]);
  assert.deepEqual(R.unpushedRest(rest), [TODAY]);
  rest = R.addRest(R.dropRest(rest, "2026-12-09"), "2026-12-09");
  assert.deepEqual(R.unpushedRest(rest), ["2026-12-09", TODAY]);
});

test("로그인 뒤 한 번 보내기: 차례로 setRestDay · 범위 밖은 다시 안 보냄 · 로그인 풀리면 멈춤", async () => {
  const calls = [];
  const db = {
    async rpc(fn, args) {
      calls.push({ fn, args });
      return { data: { applied: true, day: { date: args.p_date, rest: args.p_rest, client_ms: 1, rev: 1, updated_at: "x", can_revert: false } }, error: null };
    },
  };
  const rest = R.markRestPushed(R.addRest(R.addRest(R.addRest(R.emptyRest(), "2026-12-08"), "2026-12-09"), "2024-01-01"), ["2026-12-08"]);
  const out = await R.pushDeviceRest(db, rest, TODAY, ON);
  assert.deepEqual(calls.map((c) => [c.fn, c.args]), [[LIVE_RPC.syncSetRestDay, { p_date: "2026-12-09", p_rest: true }]], "보낸 날 · 범위 밖은 서버를 안 부름");
  assert.deepEqual(out.rest.pushed, ["2024-01-01", "2026-12-08", "2026-12-09"]);
  assert.deepEqual(out.days.map((d) => [d.date, d.rest]), [["2026-12-09", true]]);
  assert.equal(out.error, null);
  assert.deepEqual(R.unpushedRest(out.rest), [], "두 번째엔 보낼 것 없음");

  const guest = { async rpc() { return { data: null, error: { code: "42501", message: "AUTH_REQUIRED" } }; } };
  const stopped = await R.pushDeviceRest(guest, R.addRest(R.addRest(R.emptyRest(), "2026-12-09"), TODAY), TODAY, ON);
  assert.equal(stopped.error, "AUTH_REQUIRED");
  assert.deepEqual(stopped.rest.pushed, [], "못 보낸 날은 다음에 다시");
});

test("쉬는 날 모으기: 회원은 서버 것 + 안 보낸 날, 손님은 이 기기 날", () => {
  const rest = R.markRestPushed(R.addRest(R.addRest(R.emptyRest(), "2026-12-08"), TODAY), ["2026-12-08"]);
  assert.deepEqual(R.restDaysFor(rest, null), ["2026-12-08", TODAY]);
  // 서버에서 12/08 쉬기를 풀었으면(rev 2) 보낸 기기 날은 빠지고, 안 보낸 오늘은 남음.
  const server = R.mergeRestDays([day("2026-12-08", true, 1), day("2026-12-01", true, 1)], [day("2026-12-08", false, 2)]);
  assert.deepEqual(server.map((d) => [d.date, d.rest]), [["2026-12-01", true], ["2026-12-08", false]]);
  assert.deepEqual(R.restDaysFor(rest, restDates(server)), ["2026-12-01", TODAY]);
  assert.deepEqual(R.mergeRestDays([day(TODAY, true, 3)], [day(TODAY, false, 2)]).map((d) => d.rest), [true], "옛 rev 는 무시");
});

test("이어 간 주: 쉬는 날도 한 주로 · 0km 근력도 · 기록 없는 주는 이어짐이 끊길 뿐 빨간 표시 없음", () => {
  const runs = [
    { date: "2026-11-25", km: 5, sec: 1800 }, // 11/22 주
    { date: "2026-12-02", km: 0, sec: 900 }, // 11/29 주(근력)
  ];
  assert.equal(R.logStreak(runs, [], TODAY).weeks, 2, "이번 주는 아직이라 지난주까지");
  assert.equal(R.logStreak(runs, [TODAY], TODAY).weeks, 3, "오늘 쉬기 → 이번 주도 한 것");
  assert.equal(R.logStreak([{ date: "2026-11-18", km: 3, sec: 1200 }], ["2026-11-25", "2026-12-03"], TODAY).weeks, 3);
  assert.equal(R.logStreak([{ date: "2026-12-09", km: 0, sec: 0 }], [], TODAY).weeks, 0, "0km · 0초는 안 셈");
  assert.deepEqual(R.activeDays([{ id: "x", date: TODAY, km: 1, sec: 2, kind: "run", hrAvg: 150 }]), [{ date: TODAY, km: 1, sec: 2 }], "필요한 칸만");
});

test("[오늘은 쉬기] 자리: 오늘 기록 있으면 숨김 · 쉬는 날이면 쉬는 날 글 · 아니면 버튼", () => {
  assert.equal(R.restCard([], [], TODAY), "button");
  assert.equal(R.restCard([{ date: "2026-12-10", km: 5, sec: 1800 }], [], TODAY), "button", "어제 기록은 상관없음");
  assert.equal(R.restCard([], [TODAY], TODAY), "resting");
  assert.equal(R.restCard([{ date: TODAY, km: 0, sec: 600 }], [TODAY], TODAY), "hidden");
  assert.equal(R.movedOn([{ date: TODAY, km: 0, sec: 0 }], TODAY), false);
});

test("스위치: 새 서버 저장은 기본 꺼짐 → 쉬는 날 보내기 0건 · 기기 날짜 그대로(보낸 표시 안 함)", async () => {
  const calls = [];
  const db = { async rpc(fn) { calls.push(fn); return { data: null, error: null }; } };
  const rest = R.addRest(R.emptyRest(), TODAY);
  const out = await R.pushDeviceRest(db, rest, TODAY);
  assert.equal(calls.length, 0, "서버 호출 0");
  assert.deepEqual(out, { rest, days: [], error: null });
  assert.deepEqual(R.unpushedRest(out.rest), [TODAY], "켜진 뒤에 보낼 날로 남음");
});
