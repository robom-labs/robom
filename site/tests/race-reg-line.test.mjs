// 대회 상세 맨 위 한 줄: 아직 안 열린 접수는 여는 날, 열린 접수는 마감, 지난 접수는 마감됨.
import assert from "node:assert/strict";
import test from "node:test";
import { register } from "node:module";

register("./support/ts-resolve.mjs", import.meta.url);
const { raceBadge, regLine } = await import("../app/races/race-status.ts");
const race = { date: "2027-04-11", regOpen: "2026-12-30T00:10:00+09:00", regClose: "2027-02-28T18:00:00+09:00" };
const line = (today, more = {}) => regLine({ ...race, ...more }, raceBadge({ ...race, ...more }, today));

test("접수 전에는 여는 날, 여는 날부터는 마감", () => {
  assert.equal(line("2026-12-27"), "12.30(수) 00:10 시작");
  assert.equal(line("2026-12-30"), "마감 2.28(일) 18:00");
  assert.equal(line("2027-03-01"), "2.28(일) 18:00 마감됨");
  assert.equal(line("2026-12-27", { regOpen: null }), "마감 2.28(일) 18:00"); // 여는 날을 모르면 전과 같음
});

test("마감과 시작은 그날 안에서도 시각을 본다", async () => {
  const { registrationState } = await import("../data/races.ts");
  const day = { date: "2027-01-02", regOpen: "2026-12-07T10:00:00+09:00", regClose: "2026-12-28T16:00:00+09:00" };
  const key = (now, more = {}) => raceBadge({ ...day, ...more }, now).key;
  assert.equal(key("2026-12-28"), "closing"); // 날짜만 알면 그날은 받는 중
  assert.equal(key("2026-12-28T15:59"), "closing");
  assert.equal(key("2026-12-28T16:01"), "closed");
  assert.equal(key("2026-12-29T00:00"), "closed");
  assert.equal(key("2026-12-28T23:30", { regClose: "2026-12-28T23:59:00+09:00" }), "closing");
  assert.equal(key("2026-12-28T20:00", { regClose: "2026-12-28" }), "closing"); // 시각을 모르면 날짜만
  assert.equal(key("2026-12-28T20:00", { regClose: "2026-12-28T00:00:00+09:00" }), "closing");
  assert.equal(key("2026-12-07T09:59"), "soon");
  assert.equal(key("2026-12-07T10:00"), "open");
  assert.equal(registrationState(day, "2026-12-28T16:01").label, "접수 마감");
  assert.equal(registrationState(day, "2026-12-28T15:00").detail, "오늘 마감");
  assert.equal(registrationState(day, "2026-12-07T08:00").detail, "오늘 10:00 시작");
});
