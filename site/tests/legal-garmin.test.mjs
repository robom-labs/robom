// 가민 연결의 방침 공지: 시행일은 30일 뒤, 그 전에는 켤 수 없고, 가민이 바라는 다섯 가지가 모두 적혀 있다.
import assert from "node:assert/strict";
import test from "node:test";

const { GARMIN_NOTICE, PRIVACY, garminNotice, koreanDateOf } = await import("../data/legal.ts");
const site = await import("../lib/site.ts");
const today = new Date(Date.now() + 324e5).toISOString().slice(0, 10);

test("시행일은 알린 날에서 30일 뒤", () => {
  assert.equal(garminNotice("2026-12-29").effective, "2027-01-28");
  assert.equal(garminNotice("2026-12-30").effective, "2027-01-29");
});

test("시행일 전에는 가민 연결을 켤 수 없다", () => { if (site.GARMIN_ON) assert.ok(GARMIN_NOTICE.effective <= today, "시행일 전"); });

test("공지, 받는 것, 지우는 때, 달린 길, 바뀐 기록이 방침에 함께 나온다", () => {
  const text = JSON.stringify(PRIVACY);
  for (const part of [GARMIN_NOTICE.text, GARMIN_NOTICE.row[1], GARMIN_NOTICE.erase, GARMIN_NOTICE.route, GARMIN_NOTICE.change[2]]) assert.ok(text.includes(JSON.stringify(part).slice(1, -1)), part.slice(0, 40));
  assert.ok(GARMIN_NOTICE.row[0].includes(koreanDateOf(GARMIN_NOTICE.effective)));
});

test("쓰는 곳, 맡기는 곳, 팔지 않음, 인공지능, 할 수 있는 것이 빠지지 않는다", () => {
  for (const word of ["나에게", "Supabase", "팔거나", "인공지능", "연결을 끊을", "지우고", "내려받을", "따로 동의한", "심박", "달린 길"]) assert.ok(GARMIN_NOTICE.text.includes(word), word);
});
