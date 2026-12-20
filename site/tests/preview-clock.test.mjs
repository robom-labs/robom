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

test("어느 날 보아도 오늘은 LSD 90분 날이고 이번 주 숫자는 같다(달리기 2/3회 · 12.2/26km)", () => {
  assert.deepEqual({ ...story.PREVIEW_WEEK }, { week: 4, runsDone: 2, runsPlanned: 3, kmDone: 12.2, kmPlanned: 26, minutesDone: 75 });
  assert.equal(story.PREVIEW_WEEK_RUNS, "달리기 2/3회");
  for (const day of DAYS) {
    const clock = previewClock(day);
    const week = previewWeek(clock);
    assert.equal(week.length, 7);
    assert.equal(week[6].title, "LSD 90분", day);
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

test("대회 맞춤 플랜은 대회 날까지 늘 있다: 10K 뒤 6주 이상이면 그 플랜, 아니면 '지금 바꾸면 N주 하프 플랜'(1~5주는 짧은 플랜). 주는 일~토", () => {
  const at = (day) => plan.racePlanFor(previewClock(day));
  const check = (prep, day) => {
    assert.ok(prep.plan, `${day}: 플랜 있음`);
    assert.equal(prep.plan.weeks.length, prep.weeks, day);
    assert.equal(prep.plan.end, RACE, `${day}: 대회 날까지`);
    assert.equal(prep.plan.start, prep.start, day);
    assert.equal(prep.plan.weeks[0].start, prep.start, day);
    // 2주차부터는 일요일에 시작(달력 주).
    assert.ok(prep.plan.weeks.slice(1).every((week) => new Date(`${week.start}T00:00:00Z`).getUTCDay() === 0), `${day}: 일요일 시작`);
    assert.ok(prep.plan.weeks.at(-1).start <= RACE, `${day}: 마지막 주는 대회 주`);
    // 짧은 1주차는 달리는 요일이 없으면 비어 있을 수 있다("몸 풀기 주").
    assert.ok(prep.plan.weeks.every((week, index) => week.key && (week.km > 0 || index === 0)), day);
    // 마지막 주(대회 주)는 줄이기. 대회 날만 있는 주(일요일 대회)가 아니면 가장 많은 주보다 가볍다.
    const last = prep.plan.weeks.at(-1);
    assert.equal(last.phase, "taper", day);
    assert.ok(prep.weeks === 1 || last.key === "하프 대회" || last.km < Math.max(...prep.plan.weeks.map((week) => week.km)), day);
  };
  // 12/6: 10K 플랜(1/17 일 끝) 다음 날 1/18(월)부터. 1주차는 1/18~1/23, 대회 3/7(일)이 든 주까지 8주.
  const first = at("2026-12-06");
  check(first, "12/6");
  assert.deepEqual([first.mode, first.start, first.weeks, first.label], ["after10k", "2027-01-18", 8, "10K 플랜 뒤 8주"]);
  // 일요일 대회: 마지막 주는 대회 날 하나뿐, 줄이기는 그 전 주로 당겨진다.
  assert.equal(first.plan.weeks.at(-1).key, "하프 대회");
  assert.equal(first.plan.weeks.at(-2).phase, "taper");
  // 12/14: 10K 플랜이 1/25(월)에 끝나 1/26부터 7주.
  const dec14 = at("2026-12-14");
  check(dec14, "12/14");
  assert.deepEqual([dec14.mode, dec14.start, dec14.weeks, dec14.label], ["after10k", "2027-01-26", 7, "10K 플랜 뒤 7주"]);
  // 12/26: 10K 뒤로는 6주가 안 돼 → 오늘부터 12주.
  const dec26 = at("2026-12-26");
  check(dec26, "12/26");
  assert.deepEqual([dec26.mode, dec26.start, dec26.weeks, dec26.label], ["now", "2026-12-26", 12, "지금 바꾸면 12주 하프 플랜"]);
  // 1/20(수): 오늘부터 8주(맞춤 플랜 만들기와 같은 플랜), 1주차는 1/20~1/23.
  const jan20 = at("2027-01-20");
  check(jan20, "1/20");
  assert.deepEqual([jan20.mode, jan20.start, jan20.weeks, jan20.label], ["now", "2027-01-20", 8, "지금 바꾸면 8주 하프 플랜"]);
  // 2/20(토): 오늘부터 4주 — 날 세우기·줄이기 짧은 플랜. 1주차(토 하루)는 편하게 몸 풀기.
  const feb20 = at("2027-02-20");
  check(feb20, "2/20");
  assert.deepEqual([feb20.mode, feb20.start, feb20.weeks, feb20.label], ["now", "2027-02-20", 4, "지금 바꾸면 4주 하프 플랜"]);
  assert.equal(feb20.plan.weeks[0].key, "편하게 몸 풀기");
  assert.deepEqual(feb20.plan.weeks.slice(1).map((week) => week.phase), ["taper", "taper", "taper"]);
  // 3/6(토, D-1): 오늘 + 대회 주 2주.
  const mar6 = at("2027-03-06");
  check(mar6, "3/6");
  assert.deepEqual([mar6.mode, mar6.start, mar6.weeks, mar6.label], ["now", "2027-03-06", 2, "지금 바꾸면 2주 하프 플랜"]);
  // 12/7 도 10K 뒤 8주, 대회 날도 플랜(대회 주), 대회 뒤엔 끝남.
  assert.deepEqual([at("2026-12-07").mode, at("2026-12-07").weeks], ["after10k", 8]);
  check(at("2027-03-07"), "3/7");
  const after = at("2027-03-08");
  assert.equal(after.ended, true);
  assert.equal(after.plan, null);
  // 날마다 12/6 ~ 3/7 늘 플랜이 있다.
  for (let offset = 0; offset <= 91; offset += 1) check(plan.racePlanFor(previewClock(new Date(Date.UTC(2026, 11, 6 + offset)).toISOString().slice(0, 10))), `+${offset}`);
  // 10K 플랜 화면은 그대로(오늘 = 4주차 마지막 날).
  assert.equal(plan.planDate(previewClock("2027-02-20"), plan.PLAN_NOW_WEEK, plan.PLAN_TODAY_DAY), "2027-02-20");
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

test("분석(워치·건강) 자료도 같은 시계: 오늘이 같고 내 대회 D-day 가 다른 화면과 같다", async () => {
  const { insightsPreview, insightsPreviewFor, INSIGHTS_TODAY } = await import("../data/insights-preview.ts");
  const { buildInsights } = await import("../lib/insights/build.ts");
  const { daysBetween } = await import("../lib/insights/stats.ts");
  assert.equal(INSIGHTS_TODAY, PREVIEW_ANCHOR);
  assert.equal(insightsPreviewFor(0), insightsPreview);
  for (const day of [...DAYS, "2027-01-10"]) {
    const clock = previewClock(day);
    const src = insightsPreviewFor(clock.offset);
    assert.equal(src.today, clock.today, day);
    assert.equal(src.goal.date, RACE, day);
    const ins = buildInsights(src);
    // 분석 화면의 D-day(AnalysisCards: daysBetween(ins.today, goal.date))와 오늘·플랜·내 정보의 D-day 가 같다.
    assert.equal(daysBetween(ins.today, src.goal.date), story.previewRaceLeft(clock), day);
  }
  const mon = insightsPreviewFor(previewClock("2026-12-07").offset);
  assert.equal(mon.runs.length, insightsPreview.runs.length);
  assert.equal(mon.runs.at(-1).date, previewClock("2026-12-07").at(insightsPreview.runs.at(-1).date));
  assert.equal(mon.devices[0].lastSync, "2026-12-07T14:00:00+09:00");
  assert.deepEqual(mon.results.map((r) => r.date), ["2026-09-13", "2026-10-19", "2026-11-21"]);
});

test("훈련 라이브러리의 저장한 날(\"9/26\")은 미리 보기 오늘(12/6 이후)보다 앞이다", async () => {
  const source = await (await import("node:fs/promises")).readFile(new URL("../data/train-library.ts", import.meta.url), "utf8");
  const days = [...source.matchAll(/last: "(\d+)\/(\d+)"/g)].map(([, m, d]) => `2026-${m.padStart(2, "0")}-${d.padStart(2, "0")}`);
  assert.ok(days.length > 0);
  for (const day of days) assert.ok(day < PREVIEW_ANCHOR, `${day} 는 저장한 지난날`);
});
