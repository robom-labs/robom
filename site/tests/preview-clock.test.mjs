// 미리 보기 하나의 시계(lib/preview-clock): 진짜 오늘에 맞춰 이야기 날짜를 같은 날수만큼 민다.
// 시험은 날짜를 넣어(previewClock("2026-12-07")) 어느 날 돌려도 같은 결과가 나오게 한다. 빌드 없이 .ts 를 바로 불러온다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
register("./support/json-resolve.mjs", import.meta.url);
const { PREVIEW_ANCHOR, chatDayLabel, previewClock, previewOffset } = await import("../lib/preview-clock.ts");
const story = await import("../lib/preview-story.ts");
const { previewRunner, previewWeek } = await import("../data/preview-runner.ts");
const plan = await import("../data/plan.ts");
const meet = await import("../data/meet-preview.ts");
const log = await import("../data/log.ts");
const me = await import("../data/me-preview.ts");

const DAYS = ["2026-12-06", "2026-12-07", "2026-12-31", "2027-03-06", "2027-03-07", "2027-03-08"];
const RACE = "2027-03-07";

test("시계: 이야기를 써 둔 날(12/6)이 기본이고, 진짜 오늘과의 날수만큼 민다", () => {
  assert.equal(PREVIEW_ANCHOR, "2026-12-06");
  const base = previewClock();
  assert.equal(base.today, "2026-12-06");
  assert.equal(base.offset, 0);
  assert.equal(base.at("2026-12-03"), "2026-12-03");
  assert.deepEqual(base.day, { iso: "2026-12-06", month: 12, day: 6, weekday: "일", dow: 6 });

  const mon = previewClock("2026-12-07");
  assert.equal(mon.offset, 1);
  assert.equal(mon.at("2026-12-03"), "2026-12-04");
  assert.equal(mon.at("2026-12-03T19:12:00+09:00"), "2026-12-04T19:12:00+09:00", "시각이 붙은 날짜는 날짜만 민다");
  assert.equal(mon.weekdayOf("2026-12-06"), "월");
  assert.deepEqual(mon.day, { iso: "2026-12-07", month: 12, day: 7, weekday: "월", dow: 0 });

  assert.equal(previewClock("2026-12-31").at("2026-12-06"), "2026-12-31");
  assert.equal(previewClock("2027-03-08").at("2026-12-06"), "2027-03-08", "해를 넘겨도 민다");
  // 이야기보다 이른 날(기기 시계가 틀린 경우)은 민 날 없이 12/6.
  assert.equal(previewOffset("2026-12-01"), 0);
  assert.equal(previewClock("2026-12-01").today, "2026-12-06");
});

test("내 대회 날짜는 진짜 날짜라 밀지 않는다: D-91 → D-90 … D-1 → D-DAY → 끝남", () => {
  assert.equal(previewRunner.myRace.date, RACE);
  const expected = { "2026-12-06": [91, "D-91"], "2026-12-07": [90, "D-90"], "2026-12-31": [66, "D-66"], "2027-03-06": [1, "D-1"], "2027-03-07": [0, "D-DAY"], "2027-03-08": [-1, "끝남"] };
  for (const day of DAYS) {
    const clock = previewClock(day);
    assert.equal(story.previewRaceLeft(clock), expected[day][0], day);
    assert.equal(clock.dday(RACE), expected[day][1], day);
  }
});

test("어느 날 보아도 오늘은 롱런 90분 날이고 이번 주 숫자는 같다(달리기 2/3회 · 12.2/26km)", () => {
  assert.deepEqual({ ...story.PREVIEW_WEEK }, { week: 4, runsDone: 2, runsPlanned: 3, kmDone: 12.2, kmPlanned: 26, minutesDone: 75 });
  assert.equal(story.PREVIEW_WEEK_RUNS, "달리기 2/3회");
  for (const day of DAYS) {
    const clock = previewClock(day);
    const week = previewWeek(clock);
    assert.equal(week.length, 7);
    assert.equal(week[6].title, "롱런 90분", day);
    assert.equal(week[6].state, "today", day);
    assert.equal(week[6].date, clock.today, day);
    assert.equal(week[0].date, previewClock(day).at("2026-11-30"), day);
    assert.equal(week[6].day, clock.day.weekday, day);
    assert.deepEqual(week.map((item) => item.state), ["done", "done", "rest", "done", "rest", "rest", "today"], day);
    // 플랜: 4주차 마지막 칸이 오늘, 그 칸의 날짜가 진짜 오늘.
    assert.equal(plan.planDate(clock, plan.PLAN_NOW_WEEK, plan.PLAN_TODAY_DAY), clock.today, day);
    assert.equal(plan.planDayNames(clock)[plan.PLAN_TODAY_DAY], clock.day.weekday, day);
  }
  assert.deepEqual(plan.planDayNames(previewClock()), ["월", "화", "수", "목", "금", "토", "일"]);
  assert.deepEqual(plan.planDayNames(previewClock("2026-12-07")), ["화", "수", "목", "금", "토", "일", "월"]);
  assert.equal(plan.planRunMeta(previewClock()), "로봄 기본 · 화·목·토·일 · 11/9 → 1/17");
  assert.equal(plan.planRunMeta(previewClock("2026-12-07")), "로봄 기본 · 수·금·일·월 · 11/10 → 1/18");
  assert.deepEqual(plan.previewAnswers(previewClock("2026-12-07")).weekdays, [0, 2, 4, 6]);
});

test("대회 맞춤 플랜은 10K 플랜 다음 월요일부터 대회 날까지 — 날이 갈수록 주가 줄고, 6주 아래면 안내, 대회 뒤엔 끝남", () => {
  const first = plan.racePlanFor(previewClock());
  assert.equal(first.start, "2027-01-18");
  assert.equal(first.weeks, 7);
  assert.ok(first.plan, "12/6: 7주 플랜");
  assert.equal(first.plan.weeks.length, 7);
  assert.equal(first.plan.end, RACE);
  const next = plan.racePlanFor(previewClock("2026-12-07"));
  assert.equal(next.start, "2027-01-25");
  assert.equal(next.weeks, 6);
  assert.ok(next.plan, "12/7: 6주 플랜");
  const late = plan.racePlanFor(previewClock("2026-12-31"));
  assert.equal(late.plan, null);
  assert.equal(late.short, true);
  assert.equal(late.ended, false);
  for (const day of ["2027-03-06", "2027-03-07"]) assert.equal(plan.racePlanFor(previewClock(day)).ended, false, day);
  const after = plan.racePlanFor(previewClock("2027-03-08"));
  assert.equal(after.ended, true);
  assert.equal(after.plan, null);
});

test("겨울 시즌(12/1~2/28)·올해 거리는 진짜 달력에 민 기록을 더한다: 시즌 동안 늘기만 하고, 끝나면 2/28까지로 자른다", () => {
  const at = (day) => story.previewSeason(previewClock(day));
  assert.deepEqual(at("2026-12-06"), { name: "겨울", goalKm: 200, km: 12.2, from: "2026-12-01", to: "2027-02-28", ended: false, reached: false, left: 187.8 });
  assert.equal(at("2026-12-07").km, 12.2, "12/7: 이번 주 이지·템포만 시즌 안");
  assert.equal(at("2026-12-31").km, 108.6);
  let last = 0;
  // 12/6 ~ 2/28 (offset 0 ~ 84)
  for (let offset = 0; offset <= 84; offset += 3) {
    const season = story.previewSeason(previewClock(new Date(Date.UTC(2026, 11, 6 + offset)).toISOString().slice(0, 10)));
    assert.ok(season.km >= last, `시즌 거리는 줄지 않는다(+${offset}일)`);
    assert.ok(season.left >= 0);
    last = season.km;
  }
  const end = at("2027-03-06");
  assert.equal(end.ended, true);
  assert.equal(end.reached, true);
  assert.equal(end.left, 0);
  // 끝난 뒤에는 그날 본 기록에서 12/1 ~ 2/28 만 더한다(3/1 뒤 기록은 넣지 않음).
  const after = at("2027-03-08");
  assert.equal(after.ended, true);
  assert.equal(after.km, story.storyKmBetween(previewClock("2027-03-08"), "2026-12-01", "2027-03-01").km);
  assert.ok(after.km < story.storyKmBetween(previewClock("2027-03-08"), "2026-12-01", "2027-03-08").km, "3/1 뒤 기록은 시즌에 넣지 않는다");

  assert.deepEqual(story.previewYear(previewClock()), { year: 2026, km: 1284, runs: 186, goalKm: 1300, reached: false, left: 16 });
  assert.equal(story.previewYear(previewClock("2026-12-31")).km, 1284, "12월엔 올해 거리 그대로");
  const jan = story.previewYear(previewClock("2027-01-10"));
  assert.equal(jan.year, 2027);
  assert.ok(jan.km > 0 && jan.km < 60, `새해는 1월 1일부터 다시: ${jan.km}`);
});

test("모임·톡방: 정모 날짜·요일 말·주말 표시를 민다, 오늘/내일/N일 뒤·안 읽은 톡은 그대로", () => {
  const base = meet.meetPreview(previewClock());
  const sun = base.findMeet("mapo-sun-8k");
  assert.equal(sun.title, "일요일 새벽 8K");
  assert.equal(sun.diff, 0);
  assert.deepEqual([sun.month, sun.day, sun.weekday], [12, 6, "일"]);
  assert.deepEqual(base.findMeet("mapo-sat-10k").tags, ["주말"]);
  assert.equal(base.PREVIEW_TODAY_LABEL, "오늘 · 12월 6일 일요일");

  const mon = meet.meetPreview(previewClock("2026-12-07"));
  const moved = mon.findMeet("mapo-sun-8k");
  assert.equal(moved.title, "월요일 새벽 8K");
  assert.deepEqual([moved.month, moved.day, moved.weekday, moved.diff], [12, 7, "월", 0]);
  assert.equal(meet.whenOf(moved).big, "오늘 오전 7:00");
  const sat = mon.findMeet("mapo-sat-10k");
  assert.equal(sat.title, "일요일 한강 10K 정모");
  assert.equal(sat.diff, 6);
  assert.deepEqual(sat.tags, ["주말"]);
  // 목요일 저녁 정모 → 금요일 저녁(평일 저녁 그대로), 일요일 아침 정모가 월요일이 되면 주말 표시 없음.
  assert.deepEqual(mon.findMeet("mapo-thu-5k").tags, ["평일 저녁"]);
  assert.deepEqual(mon.findMeet("ydp-sun-lsd").tags, []);
  assert.equal(mon.PREVIEW_TODAY_LABEL, "오늘 · 12월 7일 월요일");
  assert.equal(mon.chatOf(mon.findRoom("hapjeong-dawn"))[0].text, "어제 · 12월 6일 일요일");
  const said = mon.chatOf(mon.findRoom("mapo-hangang")).find((item) => item.id === "m7");
  assert.equal(said.parts[0].v, "저 6:00 조예요! 일요일에 봬요");
  assert.equal(mon.DATE_TILES[0].label, "오늘");
  assert.deepEqual([mon.DATE_TILES[0].month, mon.DATE_TILES[0].day, mon.DATE_TILES[0].weekday], [12, 7, "월"]);
  assert.match(mon.SANCTION_PREVIEW.until, /^12월 8일 \(화\)/);
  assert.equal(meet.PREVIEW_UNREAD, 16);

  const newYear = meet.meetPreview(previewClock("2027-01-03"));
  assert.deepEqual([newYear.findMeet("mapo-sun-8k").month, newYear.findMeet("mapo-sun-8k").day], [1, 3]);
  assert.equal(chatDayLabel("2027-01-02", previewClock("2027-01-03")), "어제 · 1월 2일 토요일");
});

test("기록: 12/6 은 적어 둔 숫자 그대로, 다른 날은 날짜·이번 달·올해를 민 값", () => {
  const base = log.logView(previewClock());
  assert.equal(base.summary.month.m, 12);
  assert.equal(base.summary.month.km.toFixed(1), log.LOG_SUMMARY.month.km.toFixed(1));
  assert.equal(base.summary.month.runs, log.LOG_SUMMARY.month.runs);
  assert.equal(base.summary.month.gyms, log.LOG_SUMMARY.month.gyms);
  assert.equal(base.summary.month.pace, log.LOG_SUMMARY.month.pace);
  assert.equal(base.summary.prev.km.toFixed(1), log.LOG_SUMMARY.prev.km.toFixed(1));
  assert.equal(Math.round(base.summary.year.km), 1284);
  assert.equal(base.summary.year.runs, 186);
  assert.equal(base.todayDay, log.TODAY_DAY);
  assert.deepEqual(base.daily, [...log.DAILY_KM]);
  assert.equal(base.dateLabel(log.dayOf("2026-12-03")), "12월 3일 목");

  const mon = log.logView(previewClock("2026-12-07"));
  assert.equal(mon.entries.find((entry) => entry.id === "r1").date, "2026-12-04");
  assert.equal(mon.dateLabel(log.dayOf("2026-12-03")), "12월 4일 금");
  assert.equal(mon.shortDate("2026-11-20"), "11.21");
  assert.equal(mon.summary.month.km.toFixed(1), "12.2");
  const detail = mon.detail("2026-12-03-tempo");
  assert.equal(detail.run.date, "2026-12-04");
  assert.equal(detail.coach.next.date, "2026-12-07", "템포런 다음 훈련(오늘 롱런)은 진짜 오늘");
  assert.equal(detail.coach.next.today, true);

  const jan = log.logView(previewClock("2027-01-01"));
  assert.equal(jan.frame.year, 2027);
  assert.equal(jan.summary.month.m, 1);
  assert.equal(jan.summary.prev.m, 12);
  assert.equal(jan.daily.length, 1);
  assert.equal(jan.daily[0], 0, "오늘(롱런 날)은 아직 0km");
  assert.ok(jan.summary.prev.km > 80, `12월 거리: ${jan.summary.prev.km}`);
});

test("내 정보: 12/6 은 적어 둔 배지·결산 그대로, 날이 가면 받은 날·올해·시즌을 민다", () => {
  const base = me.meStory(previewClock());
  assert.deepEqual(base.badges.map((badge) => badge.date ?? null), me.BADGES.map((badge) => badge.date ?? null));
  assert.deepEqual(base.badges.find((badge) => badge.id === "y_1300").progress, me.badgeById("y_1300").progress);
  assert.deepEqual(base.badges.find((badge) => badge.id === "z_winter").progress, me.badgeById("z_winter").progress);
  assert.equal(base.badgesGot, me.BADGES_GOT);
  assert.deepEqual({ ...base.year, top: { ...base.year.top } }, { ...me.meYear, top: { ...me.meYear.top } });
  assert.deepEqual(base.totals["2026년"], me.meTotals["2026년"]);

  const mon = me.meStory(previewClock("2026-12-07"));
  assert.equal(mon.badges.find((badge) => badge.id === "p_pb").date, "2026. 11. 21");
  assert.equal(me.shiftDotted(previewClock("2026-12-07"), "2026. 11. 8"), "2026. 11. 9");

  const spring = me.meStory(previewClock("2027-03-08"));
  assert.ok(spring.badges.find((badge) => badge.id === "z_winter").date, "겨울 200km 를 넘으면 배지를 받는다");
  assert.equal(spring.season.ended, true);
  assert.equal(spring.badges.find((badge) => badge.id === "r_1").progress.now, "다음 대회");
  assert.equal(Object.keys(spring.totals)[0], "2027년");
});

test("분석(워치·건강) 자료도 같은 날수만큼 민다 — 내 대회 날짜만 진짜 날짜 그대로", async () => {
  const { insightsPreview, insightsPreviewFor } = await import("../data/insights-preview.ts");
  const { buildInsights } = await import("../lib/insights/build.ts");
  assert.equal(insightsPreviewFor(0), insightsPreview);
  const mon = insightsPreviewFor(previewClock("2026-12-07").offset);
  assert.equal(mon.today, "2026-12-06");
  assert.equal(mon.goal.date, RACE);
  assert.equal(mon.runs.length, insightsPreview.runs.length);
  assert.equal(mon.runs.at(-1).date, previewClock("2026-12-07").at(insightsPreview.runs.at(-1).date));
  assert.equal(mon.devices[0].lastSync, "2026-12-06T14:00:00+09:00");
  assert.deepEqual(mon.results.map((r) => r.date), ["2026-09-13", "2026-10-19", "2026-11-21"]);
  const late = insightsPreviewFor(previewClock("2027-01-10").offset);
  assert.ok(buildInsights(late), "해를 넘겨 민 자료로도 분석을 만든다");
});
