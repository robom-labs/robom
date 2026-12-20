// 내 플랜 기기 저장(MASTER_PLAN_V2 3-5 · ⑨ 2 "전체 주(기기 먼저)"): 손님도 회원도 먼저 이 기기에 둬요.
// 계정 저장(서버)은 13번이 열리면 같은 모양을 올려요. 여기에는 서버 호출이 없어요.
import { makePlan, type Plan, type PlanInput } from "../plan-engine";

export const PLAN_STORAGE_KEY = "robom:plan:v2";
export const PLAN_EVENT = "robom:plan";

/** 하루 표시: 했어요 · 못 했어요. */
export type DayMark = {
  state: "done" | "missed";
  /** 이어진 기록 id(있을 때) */
  runId?: string;
  /** 표시한 때(ms) */
  at: number;
};

/** 플랜이 바뀐 일 하나(자동 조정 · ⋯ 메뉴). 화면의 "바뀐 것" 줄에 써요. */
export type PlanChange = {
  /** 바뀐 날(오늘, yyyy-mm-dd) */
  on: string;
  kind: "move" | "drop" | "ease" | "repeat-week" | "rest-week" | "swap";
  /** 원래 날 */
  date: string;
  /** 옮겨 간 날(move · swap) */
  to?: string;
  title: string;
  /** 한 줄 설명(쉬운 말) */
  text: string;
  /** 자동(auto)인지 사람이 고른 것(menu)인지 */
  by: "auto" | "menu";
};

export type StoredPlan = {
  v: 2;
  id: string;
  /** 만들 때 넣은 답(다시 만들기 · 목표 바꾸기에 써요) */
  input: PlanInput;
  /** 지금 플랜(조정이 들어간 모습) */
  plan: Plan;
  createdAt: number;
  /** 날짜 → 표시 */
  marks: Record<string, DayMark>;
  changes: PlanChange[];
  /** 자동 조정을 끝낸 마지막 날(이 날까지는 다시 보지 않아요). 없으면 null */
  checkedUntil: string | null;
  /** 주를 다시 한 주(일요일 날짜)의 모음: 같은 주를 두 번 되풀이하지 않게 */
  repeated: string[];
  /** 계정에 올렸으면 서버 플랜 id */
  serverId?: string;
};

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** 저장된 글자 → 플랜. 모양이 틀리면 null(틀린 것을 고쳐 쓰지 않아요). */
export function parseStored(raw: string | null): StoredPlan | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<StoredPlan> | null;
    if (!data || data.v !== 2 || typeof data.id !== "string" || !data.input || !data.plan || data.plan.ok !== true) return null;
    const plan = data.plan;
    if (!isDate(plan.start) || !isDate(plan.end) || !Array.isArray(plan.weeks) || plan.weeks.length === 0) return null;
    if (!plan.weeks.every((week) => isDate(week.sunday) && Array.isArray(week.sessions) && week.sessions.every((item) => isDate(item.date) && Array.isArray(item.steps)))) return null;
    const marks: Record<string, DayMark> = {};
    for (const [date, mark] of Object.entries(data.marks ?? {})) {
      if (isDate(date) && mark && (mark.state === "done" || mark.state === "missed")) marks[date] = { state: mark.state, at: Number(mark.at) || 0, ...(typeof mark.runId === "string" ? { runId: mark.runId } : {}) };
    }
    return {
      v: 2, id: data.id, input: data.input, plan, createdAt: Number(data.createdAt) || 0, marks,
      changes: Array.isArray(data.changes) ? data.changes.filter((change) => change && isDate(change.on) && isDate(change.date) && typeof change.text === "string") : [],
      checkedUntil: isDate(data.checkedUntil) ? data.checkedUntil : null,
      repeated: Array.isArray(data.repeated) ? data.repeated.filter(isDate) : [],
      ...(typeof data.serverId === "string" ? { serverId: data.serverId } : {}),
    };
  } catch {
    return null;
  }
}

export const readPlan = (store: Store | null = browserStore()) => parseStored(store?.getItem(PLAN_STORAGE_KEY) ?? null);

/** 저장. 안 되면 false(저장 공간 없음 · 막힘) — 화면은 됐다고 하지 않아요. */
export function writePlan(stored: StoredPlan, store: Store | null = browserStore()) {
  if (!store) return false;
  try {
    store.setItem(PLAN_STORAGE_KEY, JSON.stringify(stored));
    if (typeof window !== "undefined") window.dispatchEvent(new Event(PLAN_EVENT));
    return true;
  } catch {
    return false;
  }
}

/** 그만두기: 기기의 플랜을 지워요. */
export function clearPlan(store: Store | null = browserStore()) {
  if (!store) return false;
  try {
    store.removeItem(PLAN_STORAGE_KEY);
    if (typeof window !== "undefined") window.dispatchEvent(new Event(PLAN_EVENT));
    return true;
  } catch {
    return false;
  }
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

/** 답 → 플랜 만들기(저장은 아직). 엔진이 못 만들면 그 까닭을 그대로 돌려줘요. */
export function createStored(input: PlanInput, now = Date.now()): { ok: true; stored: StoredPlan } | { ok: false; error: string } {
  const plan = makePlan(input);
  if (!plan.ok) return { ok: false, error: plan.error };
  return { ok: true, stored: { v: 2, id: newId(), input, plan, createdAt: now, marks: {}, changes: [], checkedUntil: null, repeated: [] } };
}

/** 처음부터: 같은 답으로 오늘부터 다시 만들어요(표시 · 바뀐 것은 비워요). */
export function restartStored(stored: StoredPlan, today: string, now = Date.now()) {
  const input = { ...stored.input, today };
  delete input.start;
  return createStored(input, now);
}

/** 그날 훈련을 했어요. 훈련이 없는 날이면 그대로 돌려줘요. */
export function markDone(stored: StoredPlan, date: string, runId?: string, now = Date.now()): StoredPlan {
  if (!stored.plan.weeks.some((week) => week.sessions.some((item) => item.date === date))) return stored;
  return { ...stored, marks: { ...stored.marks, [date]: { state: "done", at: now, ...(runId ? { runId } : {}) } } };
}

/** 표시 지우기(잘못 눌렀을 때). */
export function unmark(stored: StoredPlan, date: string): StoredPlan {
  if (!(date in stored.marks)) return stored;
  const marks = { ...stored.marks };
  delete marks[date];
  return { ...stored, marks };
}

/** 기기 플랜이 바뀔 때 부르기(다른 탭 포함). 돌려주는 값 = 그만 듣기. */
export function subscribePlan(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === PLAN_STORAGE_KEY) callback();
  };
  window.addEventListener(PLAN_EVENT, callback);
  window.addEventListener("storage", onStorage);
  // 로그아웃(lib/auth/session forgetThisBrowser)이 저장을 지운 뒤 쏘는 신호: 같은 탭 화면도 빈 플랜으로 다시 그린다.
  window.addEventListener("robom:forget", callback);
  return () => {
    window.removeEventListener(PLAN_EVENT, callback);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("robom:forget", callback);
  };
}
