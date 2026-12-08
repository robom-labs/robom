// 플랜 주 계산(§51 7절): 주는 일 ~ 토, 플랜은 오늘(또는 정한 날) 시작, 1주차는 그날 ~ 토요일. 빌드 없이 .ts 를 바로 불러온다.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const dates = await import("../lib/dates.ts");
const maker = await import("../data/plan-maker.ts");

const base = { dist: "10K", goal: 3000, mode: "period", raceDate: null, weeks: 10, weekdays: [1, 3, 5, 6], goals: ["record"], level: 2, recent10k: null, today: "2026-12-08" };
const make = (input) => maker.makePlan({ ...base, ...input });
const sundayOf = (iso) => new Date(`${iso}T00:00:00Z`).getUTCDay();
const shift = (iso, n) => dates.addDaysIso(iso, n);

test("공통 주 함수: 일요일 시작, 달력 주 번호, 토 파랑 · 일 빨강, 저장 번호(월 = 0) ↔ 칸 번호(일 = 0)", () => {
  assert.equal(dates.weekSunday("2026-12-08"), "2026-12-06");
  assert.equal(dates.weekSaturday("2026-12-08"), "2026-12-12");
  assert.equal(dates.weekSunday("2026-12-06"), "2026-12-06");
  assert.equal(dates.sundayIndex("2026-12-12"), 6);
  assert.equal(dates.calendarWeekNumber("2026-12-08", "2026-12-12"), 1);
  assert.equal(dates.calendarWeekNumber("2026-12-08", "2026-12-13"), 2);
  assert.equal(dates.calendarWeekNumber("2026-12-12", "2027-03-07"), 14);
  assert.deepEqual([...dates.SUNDAY_FIRST], ["일", "월", "화", "수", "목", "금", "토"]);
  assert.deepEqual([0, 3, 6].map(dates.dayTone), ["sun", "", "sat"]);
  assert.deepEqual([0, 5, 6].map(dates.mondayToSunday), [1, 6, 0]);
  for (let day = 0; day < 7; day += 1) assert.equal(dates.sundayToMonday(dates.mondayToSunday(day)), day);
});

test("기간 플랜: 오늘(화) 시작, 1주차는 오늘 ~ 토(5일, 편하게만), 2주차부터 일 ~ 토", () => {
  const plan = make({});
  assert.ok(plan.ok);
  assert.equal(plan.start, "2026-12-08");
  assert.equal(plan.weeks.length, 10);
  const [first, second] = plan.weeks;
  assert.deepEqual([first.start, first.end, first.days, first.sunday], ["2026-12-08", "2026-12-12", 5, "2026-12-06"]);
  assert.ok(first.sessions.every((item) => item.kind === "easy" || item.kind === "walkrun"), "짧은 1주차는 편하게만");
  assert.deepEqual([second.start, second.end, second.days], ["2026-12-13", "2026-12-19", 7]);
  assert.equal(plan.end, "2027-02-13");
  assert.equal(plan.weeks.at(-1).race, true);
  assert.equal(plan.weeks.at(-1).sessions.at(-1).kind, "race");
  assert.equal(plan.weeks.at(-1).sessions.at(-1).date, "2027-02-13");
  // 4주마다 회복 주
  assert.deepEqual(plan.weeks.filter((week) => week.light).map((week) => week.n), [4]);
});

test("모든 플랜: 칸 번호는 그 날짜의 요일(일 = 0), 고른 요일에만, 플랜 기간 안에만", () => {
  for (const weekdays of Object.values(maker.DAY_SETS)) {
    for (const today of ["2026-12-06", "2026-12-08", "2026-12-11", "2026-12-12"]) {
      for (const input of [{}, { dist: "하프", goal: 6900, mode: "race", raceDate: "2027-03-07" }, { mode: "race", raceDate: "2027-02-24" }, { dist: "5K", goal: null, goals: ["health"], level: 0, weeks: 6 }]) {
        const plan = make({ ...input, weekdays, today });
        assert.ok(plan.ok, `${weekdays} ${today} ${JSON.stringify(input)}`);
        const allowed = new Set(weekdays.map(dates.mondayToSunday));
        plan.weeks.forEach((week, index) => {
          if (index > 0) assert.equal(sundayOf(week.start), 0, "2주차부터 일요일 시작");
          for (const item of week.sessions) {
            assert.equal(item.day, sundayOf(item.date));
            assert.ok(item.date >= week.start && item.date <= week.end, `${item.date} in ${week.start}~${week.end}`);
            if (item.kind !== "race") assert.ok(allowed.has(item.day), `${item.date} 고른 요일`);
          }
        });
      }
    }
  }
});

test("대회 앞: 전날은 쉬고, 그 전 6일 안에는 짧게 2번만(이지런 · 조깅 + 빠르게 20초 × 4)", () => {
  for (const raceDate of ["2027-02-21", "2027-02-22", "2027-02-24", "2027-02-27"]) {
    for (const weekdays of Object.values(maker.DAY_SETS)) {
      const plan = make({ mode: "race", raceDate, weekdays });
      assert.ok(plan.ok, raceDate);
      const all = plan.weeks.flatMap((week) => week.sessions);
      assert.equal(all.at(-1).date, raceDate);
      assert.equal(all.at(-1).kind, "race");
      assert.ok(!all.some((item) => item.date === shift(raceDate, -1)), `${raceDate}: 전날 쉼`);
      const near = all.filter((item) => item.date >= shift(raceDate, -6) && item.date < raceDate);
      assert.ok(near.length <= 2, `${raceDate} ${weekdays}: 짧게 ${near.length}번`);
      if (near.length) assert.equal(near.at(-1).kind, "jog");
    }
  }
});

test("일·월요일 대회: 마지막 주는 대회 날 하나뿐, 줄이기 주가 한 주 앞당겨진다", () => {
  const plan = make({ dist: "하프", goal: 6900, mode: "race", raceDate: "2027-03-07" });
  assert.ok(plan.ok);
  const last = plan.weeks.at(-1);
  assert.deepEqual([last.start, last.end, last.days, last.sessions.length], ["2027-03-07", "2027-03-07", 1, 1]);
  assert.deepEqual(plan.weeks.slice(-3).map((week) => week.phase), ["taper", "taper", "taper"]);
});

test("센 날: 롱런 전날이 아니고, 센 날끼리 붙지 않는다", () => {
  for (const weekdays of Object.values(maker.DAY_SETS)) {
    for (const level of [1, 2, 3]) {
      const plan = make({ dist: "하프", goal: 6000, weeks: 14, weekdays, level });
      assert.ok(plan.ok);
      for (const week of plan.weeks) {
        const hard = week.sessions.filter((item) => item.kind === "quality").map((item) => item.date);
        const longs = week.sessions.filter((item) => item.kind === "long").map((item) => item.date);
        for (const date of hard) {
          assert.ok(!longs.includes(shift(date, 1)), `${weekdays} ${date}: 롱런 전날 아님`);
          assert.ok(!hard.includes(shift(date, 1)), `${weekdays} ${date}: 센 날 연달아 아님`);
        }
      }
    }
  }
});

test("주 횟수 2~6번만: 2번은 센 날 없이 이지런 + 롱런, 1번·7번은 안 됨", () => {
  assert.deepEqual(make({ weekdays: [5] }), { ok: false, error: "요일 2~6개 선택" });
  assert.deepEqual(make({ weekdays: [0, 1, 2, 3, 4, 5, 6] }), { ok: false, error: "요일 2~6개 선택" });
  const two = make({ weekdays: maker.DAY_SETS[2], today: "2026-12-06" });
  assert.ok(two.ok);
  assert.ok(two.weeks.every((week) => !week.sessions.some((item) => item.kind === "quality")));
  assert.deepEqual(two.weeks[1].sessions.map((item) => [item.day, item.kind]), [[3, "easy"], [6, "long"]]);
});

test("대회가 너무 가까우면 안 되고, 너무 멀면 알맞은 길이만큼 앞 일요일에 시작", () => {
  const near = make({ mode: "race", raceDate: "2027-01-03" });
  assert.equal(near.ok, false);
  const far = make({ dist: "5K", goal: 1500, mode: "race", raceDate: "2027-06-05" });
  assert.ok(far.ok);
  assert.equal(sundayOf(far.start), 0);
  assert.equal(far.weeks.length, maker.WEEK_RANGE["5K"].to);
  assert.equal(far.weeks[0].days, 7);
  const past = make({ mode: "race", raceDate: "2026-12-08" });
  assert.equal(past.ok, false);
});
