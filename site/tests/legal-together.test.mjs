// 피드와 톡 더하기의 방침 공지: 알리기 전에는 방침이 그대로이고, 시행일 전에는 스위치를 못 켠다.
import assert from "node:assert/strict";
import test from "node:test";

const { TOGETHER_NOTICE, TOGETHER_NOTICE_POSTED, togetherNotice, PRIVACY, koreanDateOf } = await import("../data/legal.ts");
const site = await import("../lib/site.ts");
const today = new Date(Date.now() + 324e5).toISOString().slice(0, 10);

test("시행일은 알린 날에서 30일 뒤", () => {
  assert.equal(togetherNotice(null), null);
  assert.equal(togetherNotice("2026-12-28").effective, "2027-01-27");
  assert.equal(togetherNotice("2026-12-31").effective, "2027-01-30");
});

test("알리지 않았거나 시행일 전이면 피드와 톡 더하기를 켤 수 없다", () => {
  if (site.NEW_UI_FEED_ON || site.NEW_UI_MORE_ON || site.UI_ERRORS_ON) assert.ok(TOGETHER_NOTICE && TOGETHER_NOTICE.effective <= today, "시행일 전");
});

test("알린 뒤에는 공지, 표, 지우는 때, 바뀐 기록이 함께 나오고, 알리기 전에는 하나도 안 나온다", () => {
  const text = JSON.stringify(PRIVACY), n = togetherNotice(TOGETHER_NOTICE_POSTED ?? "2026-12-28");
  for (const part of [n.text, n.rows[0][0], n.erase, n.change[2], n.entrust[1], n.transfer[2], n.tools]) assert.equal(text.includes(JSON.stringify(part).slice(1, -1)), TOGETHER_NOTICE_POSTED !== null, part.slice(0, 40));
  assert.ok(n.rows.every(([what]) => what.endsWith(`${koreanDateOf(n.effective)}부터`)), "줄마다 언제부터인지");
});

test("새로 받는 것이 빠짐없이 적혀 있다", () => {
  const all = JSON.stringify(togetherNotice("2026-12-28"));
  for (const word of ["피드", "댓글", "응원", "답장", "사진", "투표", "장소", "정모를 고친", "자리 알림", "친구", "토큰", "오류", "가린 글의 원문", "내보낼 때의 참가 정보", "신고를 취소한 때", "프로필 사진", "고치기 전 거리", "Google"]) assert.ok(all.includes(word), word);
});
