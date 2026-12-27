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
