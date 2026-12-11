// 자동 조정(MASTER_PLAN_V2 3-5 · 결정 표 "하루를 못 뛰면"): 몰아넣지 않아요.
//  · 쉬운 훈련을 못 했으면 그냥 지나가요(다음 날에 더하지 않아요).
//  · 강한 훈련을 못 했으면 다음 날로 옮겨요. 그 자리에 쉬운 훈련이 있었으면 빼고, 긴 달리기 · 대회가 있으면 옮기지 않아요.
//  · 긴 달리기를 못 했으면 이틀 안의 빈 날(또는 쉬운 훈련 날)로 옮겨요.
//  · 옮긴 다음 날이 또 강한 훈련이면 그 훈련은 이지런으로 바꿔요(강한 날이 이틀 이어지지 않게). 긴 달리기는 그대로.
//  · 한 주의 절반을 못 했으면 그 주를 다시 해요(기간 플랜은 한 주 늘고, 대회 플랜은 다음 주가 이 주 내용으로 바뀌어요).
//    방금 끝난 주에만 써요(다음 주 안에 열었을 때). 줄이기 주 · 대회 주 앞에서는 다시 하지 않아요.
// ⋯ 메뉴(요일 옮기기 · 일주일 쉬기)도 여기 있어요. 전부 저장된 플랜을 받아 새 플랜을 돌려주는 계산이에요.
import { addDaysIso, sundayIndex } from "../dates";
import { easyRun, type Plan, type PlanSession, type PlanWeek } from "../plan-engine";
import type { PlanChange, StoredPlan } from "./store";

/** "2026-12-13" → "12월 13일"(뒤에 "로" · "부터"가 바로 붙어요). */
const md = (iso: string) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일`;
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const sumKm = (list: readonly PlanSession[]) => Math.round(list.reduce((sum, item) => sum + item.km, 0) * 10) / 10;
/** 중요한 순서: 대회 4 · 긴 달리기 3 · 강한 훈련 2 · 나머지 1. */
export const weight = (item: Pick<PlanSession, "kind" | "hard">) => (item.kind === "race" ? 4 : item.kind === "long" ? 3 : item.kind === "quality" || item.hard ? 2 : 1);

const weekAt = (plan: Plan, date: string) => plan.weeks.find((week) => date >= week.sunday && date <= addDaysIso(week.sunday, 6)) ?? null;
export const sessionOn = (plan: Plan, date: string) => weekAt(plan, date)?.sessions.find((item) => item.date === date) ?? null;
const raceDate = (plan: Plan) => plan.weeks.flatMap((week) => week.sessions).find((item) => item.kind === "race")?.date ?? null;
const refresh = (week: PlanWeek) => {
  week.sessions.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  week.km = sumKm(week.sessions);
};

/** 그날 훈련을 빼요. 뺀 훈련을 돌려줘요. */
function take(plan: Plan, date: string) {
  const week = weekAt(plan, date);
  const index = week ? week.sessions.findIndex((item) => item.date === date) : -1;
  if (!week || index < 0) return null;
  const [gone] = week.sessions.splice(index, 1);
  refresh(week);
  return gone;
}
/** 훈련을 그날에 놓아요(그 주가 플랜 안에 있어야 해요). */
function put(plan: Plan, item: PlanSession, date: string) {
  const week = weekAt(plan, date);
  if (!week) return false;
  week.sessions.push({ ...item, date, day: sundayIndex(date) });
  refresh(week);
  return true;
}
/** 옮겨 갈 수 있는 날인지: 오늘부터 · 플랜 안 · 대회 날 앞 · 그 자리에 더 중요한(같은) 훈련이 없음. */
function free(plan: Plan, date: string, today: string, moving: PlanSession) {
  if (date < today || date > plan.end || date < plan.start) return false;
  const race = raceDate(plan);
  if (race && date >= race) return false;
  const there = sessionOn(plan, date);
  return !there || weight(there) < Math.min(2, weight(moving));
}
/** 옮긴 다음 날이 강한 훈련이면 이지런으로. 긴 달리기 · 대회는 그대로. */
function easeNext(plan: Plan, date: string, today: string, changes: PlanChange[]) {
  const next = addDaysIso(date, 1);
  const week = weekAt(plan, next);
  const item = week?.sessions.find((one) => one.date === next);
  if (!week || !item || weight(item) !== 2) return;
  const title = item.title;
  Object.assign(item, easyRun(item.km, week.paces));
  refresh(week);
  changes.push({ on: today, kind: "ease", date: next, title, text: `강한 훈련이 이틀 이어지지 않게 ${md(next)} 훈련(${title})을 이지런으로 바꿨어요.`, by: "auto" });
}

/** 못 한 훈련 하나에 규칙을 써요. */
function missed(plan: Plan, item: PlanSession, today: string, changes: PlanChange[]) {
  const rank = weight(item);
  if (rank !== 2 && rank !== 3) return; // 쉬운 훈련 · 대회는 옮기지 않아요
  const reach = rank === 3 ? 2 : 1;
  for (let step = 1; step <= reach; step += 1) {
    const to = addDaysIso(item.date, step);
    if (!free(plan, to, today, item)) continue;
    const moving = take(plan, item.date);
    if (!moving) return;
    const gone = take(plan, to);
    put(plan, moving, to);
    changes.push({ on: today, kind: "move", date: item.date, to, title: item.title, text: `못 한 훈련(${item.title})을 ${md(to)}로 옮겼어요.${gone ? ` 그날 있던 훈련(${gone.title})은 뺐어요.` : ""}`, by: "auto" });
    easeNext(plan, to, today, changes);
    return;
  }
}

/** 주를 다시: 기간 플랜은 한 주를 끼워 넣고, 대회 플랜은 다음 주를 이 주 내용으로 바꿔요. 못 하면 false. */
function repeatWeek(stored: StoredPlan, index: number, today: string, changes: PlanChange[]) {
  const plan = stored.plan;
  const week = plan.weeks[index];
  const next = plan.weeks[index + 1];
  if (!next || next.race || next.phase === "taper") return false;
  const shifted = (list: readonly PlanSession[], days: number) => list.map((item) => ({ ...clone(item), date: addDaysIso(item.date, days), day: sundayIndex(addDaysIso(item.date, days)) }));
  if (stored.input.mode === "period") {
    for (const later of plan.weeks.slice(index + 1)) {
      later.n += 1;
      later.sunday = addDaysIso(later.sunday, 7);
      later.start = addDaysIso(later.start, 7);
      later.end = addDaysIso(later.end, 7);
      later.sessions = shifted(later.sessions, 7);
    }
    const again: PlanWeek = { ...clone(week), n: week.n + 1, sunday: addDaysIso(week.sunday, 7), start: addDaysIso(week.sunday, 7), end: addDaysIso(week.sunday, 13), days: 7, sessions: shifted(week.sessions, 7) };
    plan.weeks.splice(index + 1, 0, again);
    plan.end = addDaysIso(plan.end, 7);
    plan.phases = plan.phases.map((phase) => ({ ...phase, from: phase.from > week.n ? phase.from + 1 : phase.from, to: phase.to >= week.n ? phase.to + 1 : phase.to }));
    changes.push({ on: today, kind: "repeat-week", date: week.sunday, to: again.sunday, title: `${week.n}주차`, text: `${week.n}주차를 절반도 못 해서 이번 주에 다시 해요. 플랜이 한 주 늘었어요.`, by: "auto" });
  } else {
    next.sessions = shifted(week.sessions, 7).filter((item) => item.date >= next.start && item.date <= next.end);
    next.paces = clone(week.paces);
    next.light = week.light;
    refresh(next);
    changes.push({ on: today, kind: "repeat-week", date: week.sunday, to: next.sunday, title: `${week.n}주차`, text: `${week.n}주차를 절반도 못 해서 이번 주에 다시 해요. 대회 날은 그대로예요.`, by: "auto" });
  }
  stored.repeated.push(week.sunday);
  return true;
}

export type AdjustResult = { stored: StoredPlan; /** 이번에 새로 바뀐 것 */ changes: PlanChange[] };

/**
 * 오늘 화면을 열 때 한 번: 어제까지를 살펴 못 한 훈련을 조정해요.
 * runs = 기록(날짜 · id). 그날 기록이 있으면 훈련을 한 것으로 표시해요(기록과 이어짐).
 * 같은 날 두 번 불러도 결과가 같아요(checkedUntil).
 */
export function autoAdjust(input: StoredPlan, today: string, runs: readonly { id: string; date: string }[] = [], now = Date.now()): AdjustResult {
  const stored = clone(input);
  const plan = stored.plan;
  const changes: PlanChange[] = [];
  const runOn = new Map(runs.map((run) => [run.date, run.id]));
  // 기록이 있는 날 = 한 날(오늘 포함)
  for (const item of plan.weeks.flatMap((week) => week.sessions)) {
    const runId = runOn.get(item.date);
    if (runId && item.date <= today && !stored.marks[item.date]) stored.marks[item.date] = { state: "done", runId, at: now };
  }
  const yesterday = addDaysIso(today, -1);
  let day = stored.checkedUntil && stored.checkedUntil >= plan.start ? addDaysIso(stored.checkedUntil, 1) : plan.start;
  for (; day <= yesterday && day <= plan.end; day = addDaysIso(day, 1)) {
    const item = sessionOn(plan, day);
    const done = stored.marks[day]?.state === "done";
    if (item && !done) stored.marks[day] = { state: "missed", at: now };
    // 토요일: 그 주를 절반도 못 했는지 먼저 봐요(다시 하는 주라면 하루 옮기기는 하지 않아요)
    let repeated = false;
    // 방금 끝난 주만 다시 해요: 몇 주 만에 열었을 때 옛 주를 줄줄이 되풀이하지 않게.
    if (sundayIndex(day) === 6 && today <= addDaysIso(day, 7)) {
      const index = plan.weeks.findIndex((week) => day >= week.sunday && day <= addDaysIso(week.sunday, 6));
      const week = plan.weeks[index];
      if (week && week.days === 7 && !week.race && !stored.repeated.includes(week.sunday)) {
        const planned = week.sessions.length;
        const did = week.sessions.filter((one) => stored.marks[one.date]?.state === "done").length;
        if (planned >= 2 && did * 2 < planned) repeated = repeatWeek(stored, index, today, changes);
      }
    }
    if (item && !done && !repeated) missed(plan, item, today, changes);
  }
  if (yesterday >= plan.start) stored.checkedUntil = yesterday > plan.end ? plan.end : yesterday;
  stored.changes = [...stored.changes, ...changes].slice(-60);
  return { stored, changes };
}

type MenuResult = { ok: true; stored: StoredPlan } | { ok: false; error: string };

/** ⋯ 요일 옮기기: 훈련을 다른 날로. 그날에 훈련이 있으면 서로 바꿔요. */
export function moveSession(input: StoredPlan, from: string, to: string, today: string): MenuResult {
  const stored = clone(input);
  const plan = stored.plan;
  const item = sessionOn(plan, from);
  if (!item) return { ok: false, error: "옮길 훈련이 없어요." };
  if (item.kind === "race") return { ok: false, error: "대회 날은 옮길 수 없어요." };
  if (from < today || to < today) return { ok: false, error: "지난 날로는 옮길 수 없어요." };
  if (from === to) return { ok: true, stored };
  const race = raceDate(plan);
  if (to < plan.start || to > plan.end || (race && to >= race)) return { ok: false, error: "플랜 안의 날로만 옮길 수 있어요." };
  const moving = take(plan, from)!;
  const other = take(plan, to);
  put(plan, moving, to);
  if (other) put(plan, other, from);
  stored.changes = [...stored.changes, { on: today, kind: other ? "swap" as const : "move" as const, date: from, to, title: item.title, text: other ? `${md(from)} 훈련(${item.title})과 ${md(to)} 훈련(${other.title})의 날을 바꿨어요.` : `훈련(${item.title})을 ${md(to)}로 옮겼어요.`, by: "menu" as const }].slice(-60);
  return { ok: true, stored };
}

/** ⋯ 일주일 쉬기: 오늘부터 7일의 훈련을 빼요(대회 날은 그대로). 돌아오는 첫 훈련이 강한 훈련이면 이지런으로 바꿔요. */
export function restWeek(input: StoredPlan, today: string): MenuResult {
  const stored = clone(input);
  const plan = stored.plan;
  const until = addDaysIso(today, 6);
  let count = 0;
  for (const week of plan.weeks) {
    const keep = week.sessions.filter((item) => item.date < today || item.date > until || item.kind === "race");
    count += week.sessions.length - keep.length;
    week.sessions = keep;
    refresh(week);
  }
  if (count === 0) return { ok: false, error: "앞으로 7일 동안은 훈련이 없어요." };
  const changes: PlanChange[] = [{ on: today, kind: "rest-week", date: today, to: until, title: "일주일 쉬기", text: `${md(today)}부터 ${md(until)}까지 쉬어요. 훈련 ${count}개를 뺐어요.`, by: "menu" }];
  const back = plan.weeks.flatMap((week) => week.sessions).find((item) => item.date > until);
  if (back && weight(back) === 2) {
    const week = weekAt(plan, back.date)!;
    const title = back.title;
    Object.assign(back, easyRun(back.km, week.paces));
    refresh(week);
    changes.push({ on: today, kind: "ease", date: back.date, title, text: `쉬고 돌아오는 첫 훈련(${title})은 이지런으로 바꿨어요.`, by: "menu" });
  }
  stored.changes = [...stored.changes, ...changes].slice(-60);
  return { ok: true, stored };
}
