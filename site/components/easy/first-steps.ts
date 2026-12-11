// 초보 길(MASTER_PLAN_V2 ⑱-2 · ⑱-9 · 판 Easy ①②③): 수준 고르기 · 쉬운 화면 "오늘 이거 하나" · 끝난 뒤 느낌 한 번 · 시간 도장.
// 자리: 첫걸음 단계 · 초보 프로그램 7개 · fitToTime · 진행 lib 은 기획 방 PR(lib/blocks …)이 들어오면 그쪽으로 옮긴다.
// 지금은 화면이 쓸 만큼만(프로그램 4개의 회차 · 주 2번) 여기 두고, 같은 모양(steps[])으로 만들어 TrackArt · 타이머가 그대로 읽는다.
// 기록은 기기에만(localStorage) — v2 규칙 3 "기기 먼저". 몸 자료는 받지 않는다.
import type { Step } from "@/lib/plan-engine/steps";

/** 쉬지 않고 달릴 수 있는 시간 → 고르는 다섯 칸(⑱-2 "수준 고르기는 그림 하나"). */
export type StartPick = "walk" | "walkrun" | "run30" | "easy" | "record";

export type PickInfo = { id: StartPick; can: string; step: string; name: string };

export const PICKS: readonly PickInfo[] = [
  { id: "walk", can: "아직", step: "첫걸음 1", name: "걷기부터" },
  { id: "walkrun", can: "1~5분", step: "첫걸음 2", name: "걷다 뛰다" },
  { id: "run30", can: "10~20분", step: "첫걸음 3", name: "30분 달리기" },
  { id: "easy", can: "30분 넘게", step: "입문", name: "편하게 달리기" },
  { id: "record", can: "10K 기록 있음", step: "내 기록대로", name: "내 기록대로" },
];

export const pickOf = (id: string | null | undefined): StartPick | null => (PICKS.some((pick) => pick.id === id) ? (id as StartPick) : null);

export type Program = { id: Exclude<StartPick, "record">; name: string; weeks: number; perWeek: 2; sessions: Session[] };
export type Session = { name: string; min: number; steps: Step[]; /** 이 회차에서 쉬지 않고 이어 달린 가장 긴 분(시간 도장) */ runMin: number; walk: boolean };

const walkOnly = (min: number): Session => ({ name: `걷기 ${min}분`, min, steps: [{ kind: "walk", min, effort: 1 }], runMin: 0, walk: true });
const walkRun = (run: number, walk: number, reps: number): Session => ({
  name: `걷뛰 ${Math.round((run + walk) * reps - walk)}분`,
  min: Math.round((run + walk) * reps - walk),
  steps: [{ kind: "easy", min: run, effort: 1, reps, rest: { kind: "walk", min: walk, effort: 1 } }],
  runMin: run,
  walk: false,
});
const easyRun = (min: number): Session => ({ name: `편하게 ${min}분`, min, steps: [{ kind: "walk", min: 3, effort: 1 }, { kind: "easy", min, effort: 1 }, { kind: "walk", min: 3, effort: 1 }], runMin: min, walk: false });

/** 회차를 주 2번씩 늘어놓는다(같은 주 두 회차는 같은 훈련). */
const twice = (list: Session[]) => list.flatMap((session) => [session, session]);

export const PROGRAMS: Record<Program["id"], Program> = {
  walk: { id: "walk", name: "걷기부터", weeks: 4, perWeek: 2, sessions: twice([walkOnly(20), walkOnly(25), walkOnly(30), walkOnly(40)]) },
  walkrun: {
    id: "walkrun",
    name: "처음 달리기",
    weeks: 8,
    perWeek: 2,
    sessions: twice([walkRun(1, 2, 7), walkRun(1, 2, 7), walkRun(2, 2, 5), walkRun(3, 1, 5), walkRun(3, 1, 6), walkRun(5, 1, 4), walkRun(10, 2, 2), easyRun(30)]).map((session, index, all) => (index === all.length - 1 || index === all.length - 2 ? { ...session, name: "편하게 30분" } : session)),
  },
  run30: { id: "run30", name: "5K 첫 완주", weeks: 8, perWeek: 2, sessions: twice([easyRun(20), easyRun(22), easyRun(25), easyRun(25), easyRun(28), easyRun(30), easyRun(32), easyRun(35)]) },
  easy: { id: "easy", name: "주 2번 가볍게", weeks: 0, perWeek: 2, sessions: twice([easyRun(30)]) },
};

/** 숨 기준(⑱-2 "페이스 숫자 대신 숨"): 말 술술 · 짧은 말 · 말 못 함. 초보 길은 언제나 첫 칸. */
export const BREATH = [
  { id: "talk", name: "말 술술" },
  { id: "short", name: "짧은 말" },
  { id: "none", name: "말 못 함" },
] as const;

export type Feel = "easy" | "good" | "hard";
export const FEELS: readonly { id: Feel; name: string }[] = [
  { id: "easy", name: "쉬웠어요" },
  { id: "good", name: "딱 좋아요" },
  { id: "hard", name: "힘들었어요" },
];

/** 시간 도장 사다리(⑱-9 내 정보): 아래에서 위로. */
export type StampId = "walk" | "walkrun" | "run5" | "run10" | "run20" | "run30" | "km3" | "km5";
export const STAMPS: readonly { id: StampId; name: string; badge: string }[] = [
  { id: "walk", name: "첫 걷기", badge: "1" },
  { id: "walkrun", name: "첫 걷뛰", badge: "2" },
  { id: "run5", name: "5분 이어 달리기", badge: "5" },
  { id: "run10", name: "10분 이어 달리기", badge: "10" },
  { id: "run20", name: "20분 이어 달리기", badge: "20" },
  { id: "run30", name: "30분 이어 달리기", badge: "30" },
  { id: "km3", name: "첫 3km", badge: "3k" },
  { id: "km5", name: "첫 5K", badge: "5K" },
];

// ── 기기 저장 ──
export type LogItem = { day: string; kind: "done" | "rest"; sec?: number; runMin?: number; walk?: boolean; feel?: Feel; session?: number; /** 힘들었어요 → 다음에 같은 훈련 한 번 더(앞으로 가지 않음) */ hold?: boolean };
export type EasyState = { pick: StartPick; startedDay: string; log: LogItem[]; later?: string };

export const EASY_KEY = "robom:easy:v1";
export const EASY_EVENT = "robom:easy";

export function readEasy(): EasyState | null {
  try {
    const raw = window.localStorage.getItem(EASY_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as EasyState;
    return pickOf(value?.pick) && Array.isArray(value.log) ? value : null;
  } catch {
    return null;
  }
}

export function writeEasy(next: EasyState | null) {
  try {
    if (next) window.localStorage.setItem(EASY_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(EASY_KEY);
  } catch { /* 저장이 막혀 있으면 이 화면에서만 */ }
  window.dispatchEvent(new Event(EASY_EVENT));
}

/** 그 지역 날짜(YYYY-MM-DD). */
export const dayOf = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** 월요일 시작 주의 첫날. */
export function weekStart(day: string) {
  const date = new Date(`${day}T12:00:00`);
  const back = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - back);
  return dayOf(date);
}

/** 프로그램 진행: 다음 회차(못 한 날은 쌓이지 않음 — 한 것만 센다), 주차, 이번 주 한 횟수(쉬기 포함, ⑱-2). */
export function progressOf(state: EasyState, today: string) {
  const program = state.pick === "record" ? null : PROGRAMS[state.pick];
  const done = state.log.filter((item) => item.kind === "done" && !item.hold).length;
  const total = program?.sessions.length ?? 0;
  const loop = program && program.weeks === 0;
  const index = program ? (loop ? done % total : Math.min(done, total - 1)) : 0;
  const finished = Boolean(program && !loop && done >= total);
  const week = program ? (loop ? Math.floor(done / program.perWeek) + 1 : Math.min(program.weeks, Math.floor(Math.min(done, total - 1) / program.perWeek) + 1)) : 1;
  const thisWeek = weekStart(today);
  const weekDone = state.log.filter((item) => weekStart(item.day) === thisWeek).length;
  const doneToday = state.log.some((item) => item.day === today);
  return { program, session: program?.sessions[index] ?? null, index, week, weekDone: Math.min(weekDone, 2), finished, doneToday, later: state.later === today };
}

/** 도장: 한 기록에서 저절로(이어 달린 분 · 걷기). 거리 도장은 웹 타이머가 거리를 모르므로 기록 방(⑱-7)이 채운다. */
export function stampsOf(log: readonly LogItem[]): Partial<Record<StampId, string>> {
  const got: Partial<Record<StampId, string>> = {};
  const give = (id: StampId, day: string) => { if (!got[id]) got[id] = day; };
  for (const item of [...log].sort((a, b) => a.day.localeCompare(b.day))) {
    if (item.kind !== "done") continue;
    if (item.walk) give("walk", item.day);
    const run = item.runMin ?? 0;
    if (run > 0) { give("walk", item.day); give("walkrun", item.day); }
    if (run >= 5) give("run5", item.day);
    if (run >= 10) give("run10", item.day);
    if (run >= 20) give("run20", item.day);
    if (run >= 30) give("run30", item.day);
  }
  return got;
}

/** 달린 날 수(⑱-9: 큰 숫자는 km 대신 달린 날 수). */
export const daysOf = (log: readonly LogItem[]) => new Set(log.filter((item) => item.kind === "done").map((item) => item.day)).size;

/** 실제로 한 만큼에서 이어 달린 가장 긴 분(끝내기를 일찍 눌렀을 때). */
export function runMinDone(session: Session, sec: number) {
  if (session.walk) return 0;
  const step = session.steps.find((item) => item.kind === "easy");
  if (!step?.min) return 0;
  const warm = session.steps[0]?.kind === "walk" ? (session.steps[0].min ?? 0) * 60 : 0;
  return Math.max(0, Math.min(step.min, Math.floor((sec - warm) / 60)));
}
