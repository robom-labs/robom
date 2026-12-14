// 자리 · 도구 묻기 · 기억(§64-1): 기본 한 쌍 · 오늘만 · 3일 이어 바꾸면 기본이 바뀜 · 하루 넘기면 오늘만이 사라짐.
// 모두 순수 함수 — 상태와 날짜("YYYY-MM-DD", 앱의 하루 넘김 시각을 반영한 날)를 받아 새 상태 · 결정을 돌려줘요.
// 저장은 부르는 쪽이 해요(앱 robom:strength:setup:v1 · 사이트 같은 이름, 기기 안에만).
import type { KitSetup } from "./types";

/** 기기 안 한 칸에 두는 값. floor · band = 기본, today = 칩으로 바꾼 오늘만, log = 3일 규칙용(기본과 다른 오늘만, 날짜 순 최근 3일). */
export type KitSetupState = {
  v: 1;
  floor: boolean;
  band: boolean;
  /** 시트에서 두 줄을 다 골랐나(골랐으면 다시 안 물음) */
  answered: boolean;
  /** 시트를 고르지 않고 닫은 수(1번까지는 다음 근력 때 한 번 더 물음) */
  closed: number;
  today: (KitSetup & { date: string }) | null;
  log: (KitSetup & { date: string })[];
};

/** 처음 상태: 서서 · 맨몸(어디서나 되는 쪽) · 아직 안 물음. */
export const emptySetup = (): KitSetupState => ({ v: 1, floor: false, band: false, answered: false, closed: 0, today: null, log: [] });

const same = (a: KitSetup, b: KitSetup) => a.floor === b.floor && a.band === b.band;
const pair = (value: KitSetup): KitSetup => ({ floor: value.floor, band: value.band });
/** "YYYY-MM-DD" → 날 번호(UTC 셈이라 기기 시간대와 상관없음). */
export function dayNumber(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.round(Date.UTC(y, (m || 1) - 1, d || 1) / 86_400_000);
}

/** 근력 블록이 열릴 때 시트를 띄울지: 아직 안 골랐고 · 그냥 닫은 게 1번 이하. */
export const shouldAsk = (state: KitSetupState) => !state.answered && state.closed < 2;

/** 시트에서 두 줄을 다 고름 → 그 쌍이 기본. */
export const answerSheet = (state: KitSetupState, setup: KitSetup): KitSetupState => ({ ...state, ...pair(setup), answered: true, today: null, log: [] });

/** 시트를 그냥 닫음 → 서서 · 맨몸 그대로 시작, 다음 근력 때 한 번 더(그 뒤로는 안 물음). */
export const closeSheet = (state: KitSetupState): KitSetupState => ({ ...state, closed: state.closed + 1 });

/** 하루 넘김: 날짜가 다른 오늘만은 버려요. */
export const rollover = (state: KitSetupState, date: string): KitSetupState => (state.today && state.today.date !== date ? { ...state, today: null } : state);

/** 그날 쓰는 쌍: 오늘만이 그날 것이면 그것, 아니면 기본. */
export function setupFor(state: KitSetupState, date: string): KitSetup {
  return state.today && state.today.date === date ? pair(state.today) : pair(state);
}

/** 오늘만 표시를 보일지(칩의 작은 "오늘"). */
export const isTodayOnly = (state: KitSetupState, date: string) => !!state.today && state.today.date === date;

export type ToggleResult = {
  state: KitSetupState;
  /** 3일 이어 바꿔 기본이 바뀌었으면 바뀌기 전 기본([되돌리기]용), 아니면 null. */
  promoted: KitSetup | null;
};

/**
 * 칩 한 번 = 그 줄을 반대쪽으로(오늘만). 기본과 같아지면 오늘만을 지워요.
 * 같은 쌍을 3일 이어(날짜가 하루씩) 오늘만으로 쓰면 기본이 그 쌍으로 바뀌어요.
 */
export function toggleToday(state: KitSetupState, which: "floor" | "band", date: string): ToggleResult {
  const now = setupFor(state, date);
  return chooseToday(state, { ...now, [which]: !now[which] }, date);
}

/** 오늘만 쌍을 바로 정하기(운동 중 바꾸기 · 넘어가기 창). 규칙은 toggleToday 와 같아요. */
export function chooseToday(state: KitSetupState, setup: KitSetup, date: string): ToggleResult {
  const base = pair(state);
  const next = pair(setup);
  const others = state.log.filter((entry) => entry.date !== date);
  if (same(next, base)) return { state: { ...state, today: null, log: others }, promoted: null };
  const log = [...others, { ...next, date }].sort((a, b) => dayNumber(a.date) - dayNumber(b.date)).slice(-3);
  const day = dayNumber(date);
  const streak = log.length === 3 && log.every((entry, i) => same(entry, next) && dayNumber(entry.date) === day - (2 - i));
  if (streak) return { state: { ...state, ...next, today: null, log: [] }, promoted: base };
  return { state: { ...state, today: { ...next, date }, log }, promoted: null };
}

/** [계속 이렇게]: 오늘 쓰는 쌍을 기본으로. */
export function keepToday(state: KitSetupState, date: string): KitSetupState {
  return { ...state, ...setupFor(state, date), answered: true, today: null, log: [] };
}

/** [되돌리기]: 3일 규칙으로 바뀐 기본을 되돌림. 오늘은 바꾼 쌍을 그대로 쓰고(오늘만) 3일 셈은 처음부터. */
export function undoPromote(state: KitSetupState, previous: KitSetup, date: string): KitSetupState {
  const now = pair(state);
  return { ...state, ...pair(previous), today: same(now, previous) ? null : { ...now, date }, log: [] };
}

/** 설정 › 근력 › 자리 · 도구 = 기본값을 바로 정함. */
export const setDefault = (state: KitSetupState, setup: KitSetup): KitSetupState => ({ ...state, ...pair(setup), answered: true, today: null, log: [] });

/** 저장해 둔 값을 읽어 올 때: 모양이 틀리면 처음 상태(망가진 값으로 멈추지 않음). */
export function readSetup(value: unknown): KitSetupState {
  if (!value || typeof value !== "object") return emptySetup();
  const raw = value as Partial<KitSetupState>;
  const okPair = (item: unknown): item is KitSetup & { date: string } =>
    !!item && typeof item === "object" && typeof (item as KitSetup).floor === "boolean" && typeof (item as KitSetup).band === "boolean" && typeof (item as { date: unknown }).date === "string";
  return {
    v: 1,
    floor: raw.floor === true,
    band: raw.band === true,
    answered: raw.answered === true,
    closed: typeof raw.closed === "number" && raw.closed >= 0 ? Math.floor(raw.closed) : 0,
    today: okPair(raw.today) ? { floor: raw.today.floor, band: raw.today.band, date: raw.today.date } : null,
    log: Array.isArray(raw.log) ? raw.log.filter(okPair).map((entry) => ({ floor: entry.floor, band: entry.band, date: entry.date })).slice(-3) : [],
  };
}
