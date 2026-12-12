// 내 플랜 기기 저장 · 자동 조정 · ⋯ 메뉴 · 손님 것 옮기기(lib/plan-store) 시험 — MASTER_PLAN_V2 3-5 · ⑨ 2.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const S = await import("../lib/plan-store/index.ts");
const D = await import("../lib/dates.ts");

const START = "2026-12-13"; // 일요일
const memory = () => {
  const map = new Map();
  return { map, getItem: (key) => map.get(key) ?? null, setItem: (key, value) => void map.set(key, value), removeItem: (key) => void map.delete(key) };
};
const make = (extra = {}) => {
  const made = S.createStored({ km: 10, goal: "record", goalSec: 52 * 60, level: 4, mode: "period", weeks: 10, weekdays: [0, 1, 2, 3, 5, 6], today: START, ...extra }, 1);
  assert.ok(made.ok, made.error);
  return made.stored;
};
const all = (stored) => stored.plan.weeks.flatMap((week) => week.sessions);
const on = (stored, date) => S.sessionOn(stored.plan, date);
/** date 앞의 훈련을 전부 한 것으로(다른 규칙이 끼어들지 않게). */
const doneBefore = (stored, date) => {
  let out = stored;
  for (const item of all(stored)) if (item.date < date) out = S.markDone(out, item.date, undefined, 5);
  return { ...out, checkedUntil: D.addDaysIso(date, -1) };
};
const count = (stored) => all(stored).length;
const totalKm = (stored) => Math.round(all(stored).reduce((sum, item) => sum + item.km, 0) * 10) / 10;
const sane = (stored, label) => {
  const dates = all(stored).map((item) => item.date);
  assert.equal(new Set(dates).size, dates.length, `${label}: 하루에 훈련 하나`);
  for (const week of stored.plan.weeks) {
    assert.equal(week.km, Math.round(week.sessions.reduce((sum, item) => sum + item.km, 0) * 10) / 10, `${label}: ${week.n}주차 거리 합`);
    for (const item of week.sessions) {
      assert.ok(item.date >= week.sunday && item.date <= D.addDaysIso(week.sunday, 6), `${label}: ${item.date} 는 ${week.n}주차 안`);
      assert.equal(item.day, D.sundayIndex(item.date), `${label}: 요일 번호`);
    }
    assert.deepEqual(week.sessions.map((item) => item.date), [...week.sessions.map((item) => item.date)].sort(), `${label}: 날짜 순서`);
  }
  assert.deepEqual(stored.plan.weeks.map((week) => week.n), stored.plan.weeks.map((_, index) => index + 1), `${label}: 주 번호`);
};

test("기기 저장: 만들기 → 저장 → 읽기 · 그만두기 · 깨진 값 · 처음부터", () => {
  const store = memory();
  assert.equal(S.readPlan(store), null);
  const stored = make();
  assert.ok(S.writePlan(stored, store));
  assert.deepEqual(S.readPlan(store), stored);
  assert.ok(store.map.has(S.PLAN_STORAGE_KEY) && S.PLAN_STORAGE_KEY === "robom:plan:v2");
  assert.equal(S.parseStored("{깨짐"), null);
  assert.equal(S.parseStored(JSON.stringify({ ...stored, v: 1 })), null);
  assert.equal(S.parseStored(JSON.stringify({ ...stored, plan: { ...stored.plan, weeks: [] } })), null);
  assert.equal(S.writePlan(stored, { getItem: () => null, removeItem() {}, setItem: () => { throw new Error("꽉 참"); } }), false, "저장이 안 되면 false");
  assert.equal(S.writePlan(stored, null), false);
  assert.ok(S.clearPlan(store));
  assert.equal(S.readPlan(store), null);
  const bad = S.createStored({ km: 10, goal: "record", goalSec: null, mode: "period", weeks: 8, weekdays: [1, 3], today: START });
  assert.equal(bad.ok, false);
  assert.ok(bad.error.length > 0);
  const again = S.restartStored({ ...stored, input: { ...stored.input, start: "2026-12-20" } }, "2027-01-05", 9);
  assert.ok(again.ok);
  assert.equal(again.stored.plan.start, "2027-01-05");
  assert.notEqual(again.stored.id, stored.id);
  assert.deepEqual(again.stored.marks, {});
  const first = all(stored)[0].date;
  const marked = S.markDone(stored, first, "run-1", 7);
  assert.deepEqual(marked.marks[first], { state: "done", at: 7, runId: "run-1" });
  assert.equal(S.markDone(stored, "2020-01-01"), stored, "훈련 없는 날은 표시하지 않아요");
  assert.deepEqual(S.unmark(marked, first).marks, {});
});

test("하루를 못 뛰면: 쉬운 훈련은 지나가고 · 강한 훈련은 다음 날로 · 긴 달리기는 이틀 안으로", () => {
  const stored = make();
  const sessions = all(stored).filter((item) => item.date > D.addDaysIso(START, 13));
  const race = sessions.find((item) => item.kind === "race")?.date ?? "9999-12-31";
  const next = (item, n = 1) => on(stored, D.addDaysIso(item.date, n));
  const inFullWeek = (item) => !stored.plan.weeks.find((week) => week.sessions.includes(item)).race && D.sundayIndex(item.date) < 5 && D.addDaysIso(item.date, 3) < race;

  // 쉬운 훈련: 아무것도 옮기지 않아요
  const easy = sessions.find((item) => S.weight(item) === 1 && inFullWeek(item));
  const easyBase = doneBefore(stored, easy.date);
  const easyOut = S.autoAdjust(easyBase, D.addDaysIso(easy.date, 1));
  assert.deepEqual(easyOut.changes, []);
  assert.equal(easyOut.stored.marks[easy.date].state, "missed");
  assert.deepEqual(all(easyOut.stored), all(easyBase), "몰아넣지 않아요");
  assert.equal(easyOut.stored.checkedUntil, easy.date);

  // 강한 훈련 + 다음 날이 비었거나 쉬운 훈련
  const hard = sessions.find((item) => S.weight(item) === 2 && inFullWeek(item) && (!next(item) || S.weight(next(item)) === 1));
  assert.ok(hard, "강한 훈련 다음 날이 쉬운 날인 주가 있어요");
  const to = D.addDaysIso(hard.date, 1);
  const there = on(stored, to);
  const base = doneBefore(stored, hard.date);
  const out = S.autoAdjust(base, to);
  assert.equal(on(out.stored, to).title, hard.title);
  assert.deepEqual(on(out.stored, to).steps, hard.steps, "훈련 내용은 그대로");
  assert.equal(on(out.stored, hard.date), null);
  assert.equal(out.stored.marks[hard.date].state, "missed");
  assert.equal(count(out.stored), count(base) - (there ? 1 : 0), "있던 쉬운 훈련은 빼요(더하지 않아요)");
  const move = out.changes.find((change) => change.kind === "move");
  assert.deepEqual([move.date, move.to, move.by, move.on], [hard.date, to, "auto", to]);
  assert.match(move.text, /^못 한 훈련\(.+\)을 \d+월 \d+일로 옮겼어요\./);
  assert.ok(totalKm(out.stored) <= totalKm(base), "거리가 늘지 않아요");
  sane(out.stored, "강한 훈련 옮김");
  // 같은 날 다시 불러도 그대로
  const twice = S.autoAdjust(out.stored, to);
  assert.deepEqual(twice.changes, []);
  assert.deepEqual(twice.stored, out.stored);
  // 늦게 열면(사흘 뒤) 옮기지 않아요
  const late = S.autoAdjust(doneBefore(stored, hard.date), D.addDaysIso(hard.date, 3));
  assert.ok(!late.changes.some((change) => change.kind === "move" && change.date === hard.date));
  assert.ok(all(late.stored).every((item) => item.date !== to || item.title === (there?.title ?? "")), "지난 날로는 옮기지 않아요");

  // 강한 훈련 + 다음 날이 긴 달리기: 그대로
  const blocked = sessions.find((item) => S.weight(item) === 2 && next(item) && S.weight(next(item)) >= 3);
  if (blocked) {
    const kept = S.autoAdjust(doneBefore(stored, blocked.date), D.addDaysIso(blocked.date, 1));
    assert.deepEqual(kept.changes, [], "긴 달리기 날은 건드리지 않아요");
  }

  // 긴 달리기: 이틀 안의 빈 날 · 쉬운 날로
  const long = sessions.find((item) => item.kind === "long" && D.addDaysIso(item.date, 3) < race && [1, 2].some((n) => !next(item, n) || S.weight(next(item, n)) === 1));
  assert.ok(long, "긴 달리기 뒤 이틀 안에 쉬운 날이 있어요");
  const longOut = S.autoAdjust(doneBefore(stored, long.date), D.addDaysIso(long.date, 1));
  const moved = longOut.changes.find((change) => change.kind === "move");
  assert.equal(moved.date, long.date);
  assert.ok(D.dayNumber(moved.to) - D.dayNumber(long.date) <= 2);
  assert.equal(on(longOut.stored, moved.to).kind, "long");
  sane(longOut.stored, "긴 달리기 옮김");
});

test("옮긴 다음 날이 강한 훈련이면 이지런으로(강한 날이 이틀 이어지지 않게)", () => {
  const stored = make({ level: 5, weekdays: [0, 1, 2, 3, 4, 5, 6] });
  // 강한 훈련이 2개 넘는 주를 찾아 월 = 강한 훈련 · 화 = 쉼 · 수 = 강한 훈련으로 놓아요
  const week = stored.plan.weeks.find((item) => !item.race && item.days === 7 && item.n > 2 && item.sessions.filter((one) => S.weight(one) === 2).length >= 2);
  assert.ok(week, "강한 훈련이 2개인 주");
  const [a, b] = week.sessions.filter((one) => S.weight(one) === 2);
  const mon = D.addDaysIso(week.sunday, 1);
  week.sessions = week.sessions.filter((one) => one === a || one === b || ![1, 2, 3].includes(D.sundayIndex(one.date)));
  Object.assign(a, { date: mon, day: 1 });
  Object.assign(b, { date: D.addDaysIso(week.sunday, 3), day: 3 });
  week.sessions.sort((x, y) => (x.date < y.date ? -1 : 1));
  const bKm = b.km;
  const bTitle = b.title;
  const out = S.autoAdjust(doneBefore(stored, mon), D.addDaysIso(mon, 1));
  assert.deepEqual(out.changes.map((change) => change.kind), ["move", "ease"]);
  assert.equal(on(out.stored, D.addDaysIso(mon, 1)).title, a.title);
  const eased = on(out.stored, D.addDaysIso(mon, 2));
  assert.deepEqual([eased.title, eased.kind, eased.hard, eased.km], ["이지런", "easy", false, bKm]);
  assert.match(out.changes[1].text, new RegExp(`훈련\\(${bTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)을 이지런으로 바꿨어요`));
  sane(out.stored, "이지런으로");
});

test("한 주의 절반을 못 하면 그 주를 다시: 기간 플랜은 한 주 늘어요", () => {
  const stored = make();
  const week = stored.plan.weeks[2];
  assert.equal(week.days, 7);
  const today = D.addDaysIso(week.sunday, 7);
  // 한 개만 함(절반 미만)
  let base = doneBefore(stored, week.sunday);
  base = S.markDone(base, week.sessions[0].date, undefined, 5);
  const out = S.autoAdjust(base, today);
  assert.deepEqual(out.changes.map((change) => change.kind), ["repeat-week"], "주를 다시 할 때는 하루 옮기기를 하지 않아요");
  assert.equal(out.stored.plan.weeks.length, stored.plan.weeks.length + 1);
  assert.equal(out.stored.plan.end, D.addDaysIso(stored.plan.end, 7));
  const again = out.stored.plan.weeks[3];
  assert.equal(again.sunday, today);
  assert.deepEqual(again.sessions.map((item) => [item.title, item.km, item.date]), week.sessions.map((item) => [item.title, item.km, D.addDaysIso(item.date, 7)]));
  assert.deepEqual(out.stored.plan.weeks[4].sessions.map((item) => [item.title, item.date]), stored.plan.weeks[3].sessions.map((item) => [item.title, D.addDaysIso(item.date, 7)]), "뒤 주는 한 주씩 밀려요");
  assert.equal(all(out.stored).at(-1).date, D.addDaysIso(all(stored).at(-1).date, 7));
  const phases = out.stored.plan.phases;
  assert.equal(phases.at(-1).to, out.stored.plan.weeks.length);
  phases.forEach((phase, index) => index && assert.equal(phase.from, phases[index - 1].to + 1, "단계가 이어져요"));
  assert.match(out.changes[0].text, /^3주차를 절반도 못 해서 이번 주에 다시 해요\. 플랜이 한 주 늘었어요\.$/);
  assert.deepEqual(out.stored.repeated, [week.sunday]);
  sane(out.stored, "주 다시(기간)");
  // 다음 날 다시 불러도 또 늘지 않아요
  const next = S.autoAdjust(out.stored, D.addDaysIso(today, 1));
  assert.equal(next.stored.plan.weeks.length, out.stored.plan.weeks.length);

  // 딱 절반을 했으면 다시 하지 않아요
  let half = doneBefore(stored, week.sunday);
  const need = Math.ceil(week.sessions.length / 2);
  for (const item of week.sessions.slice(0, need)) half = S.markDone(half, item.date, undefined, 5);
  const kept = S.autoAdjust(half, today);
  assert.ok(!kept.changes.some((change) => change.kind === "repeat-week"));
  assert.equal(kept.stored.plan.weeks.length, stored.plan.weeks.length);
});

test("한 주의 절반을 못 하면 그 주를 다시: 대회 플랜은 대회 날이 그대로", () => {
  const stored = make({ mode: "race", raceDate: "2027-03-07", weeks: undefined });
  const raceDay = all(stored).find((item) => item.kind === "race").date;
  assert.equal(raceDay, "2027-03-07");
  const week = stored.plan.weeks[2];
  const today = D.addDaysIso(week.sunday, 7);
  const out = S.autoAdjust(doneBefore(stored, week.sunday), today);
  assert.deepEqual(out.changes.map((change) => change.kind), ["repeat-week"]);
  assert.equal(out.stored.plan.weeks.length, stored.plan.weeks.length);
  assert.equal(out.stored.plan.end, stored.plan.end);
  assert.equal(all(out.stored).find((item) => item.kind === "race").date, raceDay);
  assert.deepEqual(out.stored.plan.weeks[3].sessions.map((item) => [item.title, item.km, item.date]), week.sessions.map((item) => [item.title, item.km, D.addDaysIso(item.date, 7)]));
  assert.deepEqual(out.stored.plan.weeks[4], stored.plan.weeks[4], "그 뒤 주는 그대로");
  assert.match(out.changes[0].text, /대회 날은 그대로예요\.$/);
  sane(out.stored, "주 다시(대회)");
  // 줄이기 주 · 대회 주 앞에서는 다시 하지 않아요
  const index = stored.plan.weeks.findIndex((item, i) => stored.plan.weeks[i + 1] && (stored.plan.weeks[i + 1].phase === "taper" || stored.plan.weeks[i + 1].race));
  const before = stored.plan.weeks[index];
  const none = S.autoAdjust(doneBefore(stored, before.sunday), D.addDaysIso(before.sunday, 7));
  assert.ok(!none.changes.some((change) => change.kind === "repeat-week"));
  assert.equal(all(none.stored).find((item) => item.kind === "race").date, raceDay);
});

test("기록이 있는 날은 한 것으로 · 처음 열 때는 시작 날부터 살펴요", () => {
  const stored = make();
  const [first, second] = all(stored);
  const today = D.addDaysIso(second.date, 1);
  const out = S.autoAdjust(stored, today, [{ id: "run-a", date: first.date }, { id: "other", date: "2026-01-01" }], 11);
  assert.deepEqual(out.stored.marks[first.date], { state: "done", runId: "run-a", at: 11 });
  assert.equal(out.stored.marks[second.date].state, "missed");
  assert.equal(out.stored.checkedUntil, D.addDaysIso(today, -1));
  const todayRun = S.autoAdjust(stored, first.date, [{ id: "now", date: first.date }]);
  assert.equal(todayRun.stored.marks[first.date].runId, "now", "오늘 달린 기록도 바로 이어져요");
  assert.equal(S.autoAdjust(stored, "2026-12-01").stored.checkedUntil, null, "시작 전에는 아무것도 하지 않아요");
  const far = S.autoAdjust(stored, D.addDaysIso(stored.plan.end, 30));
  assert.equal(far.stored.checkedUntil, stored.plan.end);
  assert.equal(far.stored.plan.weeks.length, stored.plan.weeks.length, "몇 주 만에 열면 옛 주를 되풀이하지 않아요");
  assert.deepEqual(far.changes, []);
  const stale = S.autoAdjust(stored, D.addDaysIso(stored.plan.weeks[2].sunday, 15));
  assert.ok(!stale.changes.some((change) => change.kind === "repeat-week" && change.date === stored.plan.weeks[2].sunday), "두 주 전 주는 다시 하지 않아요");
  assert.equal(stale.changes.filter((change) => change.kind === "repeat-week").length, 1, "방금 끝난 주만");
});

test("⋯ 메뉴: 요일 옮기기(빈 날 · 서로 바꾸기) · 일주일 쉬기", () => {
  const stored = make();
  const week = stored.plan.weeks[3];
  const today = week.sunday;
  const item = week.sessions.find((one) => S.weight(one) === 2) ?? week.sessions[0];
  const targets = S.moveTargets(stored, item.date, today);
  assert.ok(targets.length >= 1 && targets.every((date) => date >= today && date <= D.addDaysIso(week.sunday, 6) && date !== item.date));
  const empty = targets.find((date) => !on(stored, date));
  const busy = targets.find((date) => on(stored, date));
  const moved = S.moveSession(stored, item.date, empty, today);
  assert.ok(moved.ok);
  assert.equal(on(moved.stored, empty).title, item.title);
  assert.equal(on(moved.stored, item.date), null);
  assert.deepEqual(moved.stored.changes.map((change) => [change.kind, change.by]), [["move", "menu"]]);
  sane(moved.stored, "옮기기");
  const other = on(stored, busy);
  const swapped = S.moveSession(stored, item.date, busy, today);
  assert.equal(on(swapped.stored, busy).title, item.title);
  assert.equal(on(swapped.stored, item.date).title, other.title);
  assert.equal(swapped.stored.changes[0].kind, "swap");
  assert.equal(count(swapped.stored), count(stored));
  sane(swapped.stored, "바꾸기");
  assert.equal(S.moveSession(stored, item.date, D.addDaysIso(today, -1), today).error, "지난 날로는 옮길 수 없어요.");
  assert.equal(S.moveSession(stored, "2020-01-01", today, today).error, "옮길 훈련이 없어요.");
  assert.equal(S.moveSession(stored, item.date, D.addDaysIso(stored.plan.end, 3), today).error, "플랜 안의 날로만 옮길 수 있어요.");
  const racePlan = make({ mode: "race", raceDate: "2027-03-07", weeks: undefined });
  assert.equal(S.moveSession(racePlan, "2027-03-07", "2027-03-06", "2027-03-01").error, "대회 날은 옮길 수 없어요.");
  assert.deepEqual(S.moveTargets(racePlan, "2027-03-07", "2027-03-01"), []);
  const lastEasy = all(racePlan).filter((one) => one.kind !== "race").at(-1);
  assert.ok(!S.moveTargets(racePlan, lastEasy.date, "2027-03-01").includes("2027-03-07"), "대회 날로는 못 옮겨요");

  const rest = S.restWeek(stored, today);
  assert.ok(rest.ok);
  assert.equal(all(rest.stored).filter((one) => one.date >= today && one.date <= D.addDaysIso(today, 6)).length, 0);
  assert.equal(count(rest.stored), count(stored) - week.sessions.length);
  assert.equal(rest.stored.changes[0].kind, "rest-week");
  const back = all(rest.stored).find((one) => one.date > D.addDaysIso(today, 6));
  assert.ok(S.weight(back) !== 2, "돌아오는 첫 훈련은 강한 훈련이 아니에요");
  sane(rest.stored, "일주일 쉬기");
  assert.equal(S.restWeek(stored, D.addDaysIso(stored.plan.end, 1)).error, "앞으로 7일 동안은 훈련이 없어요.");
  const raceRest = S.restWeek(racePlan, "2027-03-03");
  assert.equal(all(raceRest.stored).at(-1).kind, "race", "대회 날은 남아요");
});

test("화면이 읽는 모양: 오늘 카드 · 이번 주 7칸 · 진행", () => {
  const stored = make();
  const week = stored.plan.weeks[1];
  const first = week.sessions[0];
  const restDay = [0, 1, 2, 3, 4, 5, 6].map((n) => D.addDaysIso(week.sunday, n)).find((date) => !on(stored, date));
  const card = S.todayCard(stored, first.date);
  assert.deepEqual([card.state, card.session.title, card.week.n, card.weekDone, card.weekPlanned], ["run", first.title, 2, 0, week.sessions.length]);
  const done = S.markDone(stored, first.date);
  assert.deepEqual([S.todayCard(done, first.date).state, S.todayCard(done, first.date).weekDone], ["done", 1]);
  assert.equal(S.todayCard(done, first.date).next.date, week.sessions[1].date);
  const rest = S.todayCard(stored, restDay);
  assert.deepEqual([rest.state, rest.session], ["rest", null]);
  assert.ok(rest.next.date > restDay);
  assert.equal(S.todayCard(stored, "2026-12-01").state, "before");
  assert.equal(S.todayCard(stored, D.addDaysIso(stored.plan.end, 1)).state, "after");

  const mid = week.sessions[2].date;
  const cells = S.weekDays(done, week.sunday, mid);
  assert.equal(cells.length, 7);
  assert.deepEqual(cells.map((cell) => cell.day), [0, 1, 2, 3, 4, 5, 6]);
  const state = (date) => cells.find((cell) => cell.date === date).state;
  assert.equal(state(first.date), "done");
  assert.equal(state(week.sessions[1].date), "missed");
  assert.equal(state(mid), "today");
  assert.equal(state(week.sessions.at(-1).date), "todo");
  assert.equal(state(restDay), "rest");
  assert.ok(cells.every((cell) => !cell.outside));
  assert.ok(S.weekDays(stored, D.addDaysIso(START, -7), START).every((cell) => cell.outside));

  const progress = S.planProgress(done, mid);
  assert.deepEqual([progress.weekNow, progress.weeks, progress.done, progress.doneKm], [2, stored.plan.weeks.length, 1, first.km]);
  assert.equal(progress.planned, all(stored).filter((item) => item.date < mid).length);
  assert.equal(progress.daysLeft, D.dayNumber(stored.plan.end) - D.dayNumber(mid));
  assert.equal(S.planProgress(stored, "2026-12-01").weekNow, 0);
  assert.deepEqual([S.planProgress(stored, "2028-01-01").weekNow, S.planProgress(stored, "2028-01-01").daysLeft], [stored.plan.weeks.length, 0]);
});

test("손님 것 옮기기: 로그인하면 한 번만 물어요", () => {
  const store = memory();
  const stored = make();
  const things = S.guestThings(stored, [{}, { serverId: "s1" }, {}]);
  assert.deepEqual(things, { plan: true, runs: 2 });
  assert.deepEqual(S.guestThings(S.planSynced(stored, "srv"), []), { plan: false, runs: 0 });
  assert.deepEqual(S.guestThings(null, []), { plan: false, runs: 0 });
  assert.deepEqual(S.moveAsk({ plan: false, runs: 0 }, "u1", false, store), { ask: false }, "옮길 것이 없으면 안 물어요");
  assert.deepEqual(S.moveAsk(things, "", false, store), { ask: false });
  assert.deepEqual(S.moveAsk(things, "u1", false, store), { ask: true, things, planClash: false });
  assert.equal(S.moveAsk(things, "u1", true, store).planClash, true, "계정에도 플랜이 있으면 고르게 해요");
  assert.equal(S.moveAsk({ plan: false, runs: 3 }, "u1", true, store).planClash, false);
  assert.ok(S.answerMove("u1", "later", store, 1000));
  assert.equal(S.moveAsk(things, "u1", false, store, 1000 + 6 * 86_400_000).ask, false, "나중에 = 7일 동안 안 물어요");
  assert.equal(S.moveAsk(things, "u1", false, store, 1000 + 8 * 86_400_000).ask, true);
  assert.equal(S.moveAsk(things, "u2", false, store, 2000).ask, true, "다른 계정은 따로");
  assert.ok(S.answerMove("u1", "no", store, 3000));
  assert.equal(S.moveAsk(things, "u1", false, store, 3000 + 400 * 86_400_000).ask, false, "아니요 = 다시 안 물어요");
  assert.ok(S.answerMove("u2", "moved", store, 4000));
  assert.equal(S.moveAsk(things, "u2", false, store, 9e12).ask, false);
  assert.equal(S.answerMove("u1", "no", null), false);
  store.map.set(S.GUEST_MOVE_KEY, "{깨짐");
  assert.equal(S.moveAsk(things, "u1", false, store).ask, true, "깨진 값이면 처음처럼");
});
