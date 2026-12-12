// ㉒ 대회 접수 알림 · 내 대회: 화면에 숫자 한도 없음 · 숨은 천장(알림 30 · 내 대회 100) · 서버가 숫자를 주면 그 숫자.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MY_RACE_CAP, RACE_ALERT_CAP, capFrom, myRaceLimit, raceAlertFull, raceAlertLimit, raceAlertLimitText } from "../lib/race-alert-limit.ts";

test("숨은 천장 = 서버 launch.free_open 의 race_alerts 30 · my_races 100", () => {
  assert.equal(RACE_ALERT_CAP, 30);
  assert.equal(MY_RACE_CAP, 100);
  assert.equal(raceAlertLimit(), 30);
  assert.equal(myRaceLimit(), 100);
});

test("4번째 알림도 켤 수 있다(옛 3개 한도 없음)", () => {
  for (const count of [0, 1, 2, 3, 4, 10, 29]) assert.equal(raceAlertFull(count), null, `${count}개 켠 뒤 하나 더`);
  assert.equal(raceAlertFull(30), 30);
});

test("서버가 준 숫자를 따른다 · 없거나 무제한(null)이면 천장", () => {
  assert.equal(raceAlertFull(3, 3), 3, "서버 3이면 4번째에서 그 숫자");
  assert.equal(raceAlertFull(2, 3), null);
  assert.equal(raceAlertFull(40, 50), null, "서버가 더 크면 서버 값");
  assert.equal(raceAlertFull(30, null), 30, "무제한(null) → 천장");
  for (const bad of [undefined, null, -1, 2.5, Number.NaN, Infinity]) assert.equal(capFrom(bad, 7), 7, String(bad));
  assert.equal(capFrom(0, 7), 0);
});

test("닿았을 때 한 줄: 숫자는 받은 값 · 무료 · 유료 · 프리미엄 낱말 없음", () => {
  assert.equal(raceAlertLimitText(30), "알림은 30개까지 켤 수 있어요");
  assert.equal(raceAlertLimitText(3), "알림은 3개까지 켤 수 있어요");
  assert.doesNotMatch(raceAlertLimitText(30), /무료|유료|프리미엄|업그레이드/);
});

test("대회 · 코스 화면 소스에 옛 한도 · 프리미엄 글이 없다(65-1 가)", () => {
  const files = ["app/races/RacesBrowser.tsx", "app/races/RacePanel.tsx", "components/race-detail/live.tsx", "components/race-detail/sections.tsx", "components/race-detail/RaceCourseExplorer.tsx", "components/race-detail/CourseMap.tsx", "lib/race-prefs.ts"];
  for (const file of files) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /프리미엄|PREMIUM_LIMITS|premiumHas|IconPremium|\/premium\/|곧 오픈|사전 체험|무료 알림|ALERT_LIMIT/, file);
  }
});
