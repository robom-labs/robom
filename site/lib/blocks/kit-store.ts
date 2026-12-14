// 자리 · 도구 · 최근 목록 기기 저장(§64-1 · 64-8). 기기 안 한 칸씩만 — 서버 · 계정 · 통계로 보내지 않아요.
// 자리 · 도구: 앱과 같은 이름 robom:strength:setup:v1(값 꼴 = lib/kit KitSetupState) · 규칙(오늘만 · 3일 · 하루 넘김)은 lib/kit setup.ts.
// 최근 목록: 돌려 뽑기용(종류마다 최근 몇 번의 칸 · 동작) robom:kit:recent:v1.
import { emptySetup, readSetup, rollover, setupFor, isTodayOnly, toggleToday, keepToday, undoPromote, type KitPick, type KitRecent, type KitSetup, type KitSetupState } from "../kit";

export const SETUP_STORAGE_KEY = "robom:strength:setup:v1";
export const RECENT_STORAGE_KEY = "robom:kit:recent:v1";
export const KIT_EVENT = "robom:kit";
/** 종류마다 남기는 목록 수(lib/kit 은 앞 2개만 봐요 · 같은 날 같은 블록 것은 빼고 봄). */
export const RECENT_KEEP = 4;

type Store = Pick<Storage, "getItem" | "setItem">;
const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};
const emit = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(KIT_EVENT));
};
const parse = (raw: string | null | undefined): unknown => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
function put(key: string, value: unknown, store: Store | null) {
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(value));
    emit();
    return true;
  } catch {
    return false;
  }
}

// ── 자리 · 도구 ──

/** 저장된 자리 · 도구(없거나 틀리면 처음 상태 = 서서만 · 맨몸). 하루 넘긴 오늘만은 버려요. */
export function readKitSetup(date: string, store: Store | null = browserStore()): KitSetupState {
  const state = store ? readSetup(parse(store.getItem(SETUP_STORAGE_KEY))) : emptySetup();
  return rollover(state, date);
}
export const writeKitSetup = (state: KitSetupState, store: Store | null = browserStore()) => put(SETUP_STORAGE_KEY, state, store);

/** 그날 쓰는 자리 · 도구 + 칩의 작은 "오늘" 표시. 손님 기본 = 서서만 · 맨몸. */
export function todaySetup(date: string, store: Store | null = browserStore()): KitSetup & { today: boolean } {
  const state = readKitSetup(date, store);
  return { ...setupFor(state, date), today: isTodayOnly(state, date) };
}

/** 칩 한 번 = 그 줄 반대쪽(오늘만). 3일 이어 바꿔 기본이 바뀌면 바뀌기 전 기본을 돌려줘요([되돌리기]용). */
export function toggleKitChip(which: "floor" | "band", date: string, store: Store | null = browserStore()): { setup: KitSetup; promoted: KitSetup | null } {
  const result = toggleToday(readKitSetup(date, store), which, date);
  writeKitSetup(result.state, store);
  return { setup: setupFor(result.state, date), promoted: result.promoted };
}
/** [계속 이렇게]: 오늘 쌍을 기본으로. */
export const keepKitSetup = (date: string, store: Store | null = browserStore()) => writeKitSetup(keepToday(readKitSetup(date, store), date), store);
/** [되돌리기]: 3일 규칙으로 바뀐 기본을 되돌림. */
export const undoKitPromote = (previous: KitSetup, date: string, store: Store | null = browserStore()) => writeKitSetup(undoPromote(readKitSetup(date, store), previous, date), store);

// ── 최근 목록 ──

export type RecentKind = "warmup" | "cooldown" | "strength";
type RecentEntry = { date: string; salt: string; picks: KitPick[] };
type RecentDoc = { v: 1 } & Record<RecentKind, RecentEntry[]>;
const KINDS: readonly RecentKind[] = ["warmup", "cooldown", "strength"];

function readRecentDoc(store: Store | null): RecentDoc {
  const raw = (store ? parse(store.getItem(RECENT_STORAGE_KEY)) : null) as Partial<RecentDoc> | null;
  const okPick = (pick: unknown): pick is KitPick => !!pick && typeof (pick as KitPick).slot === "string" && typeof (pick as KitPick).move === "string";
  const okEntry = (entry: unknown): entry is RecentEntry =>
    !!entry && typeof (entry as RecentEntry).date === "string" && typeof (entry as RecentEntry).salt === "string" && Array.isArray((entry as RecentEntry).picks);
  const doc = { v: 1 } as RecentDoc;
  for (const kind of KINDS) {
    const list = raw && Array.isArray(raw[kind]) ? raw[kind]! : [];
    doc[kind] = list.filter(okEntry).map((entry) => ({ date: entry.date, salt: entry.salt, picks: entry.picks.filter(okPick).map((pick) => ({ slot: pick.slot, move: pick.move })) })).slice(0, RECENT_KEEP);
  }
  return doc;
}

/** 그 종류의 최근 목록(새것 먼저). 같은 날 · 같은 블록 것은 빼요 — 다시 열어도 같은 목록이 나오게. */
export function readRecent(kind: RecentKind, date: string, salt: string, store: Store | null = browserStore()): KitRecent {
  return readRecentDoc(store)[kind].filter((entry) => !(entry.date === date && entry.salt === salt)).map((entry) => entry.picks);
}

/** 만든 목록을 최근으로 남겨요(같은 날 · 같은 블록이면 바꿔 씀). */
export function rememberRecent(kind: RecentKind, date: string, salt: string, picks: readonly KitPick[], store: Store | null = browserStore()) {
  if (!picks.length) return false;
  const doc = readRecentDoc(store);
  doc[kind] = [{ date, salt, picks: picks.map((pick) => ({ slot: pick.slot, move: pick.move })) }, ...doc[kind].filter((entry) => !(entry.date === date && entry.salt === salt))].slice(0, RECENT_KEEP);
  return put(RECENT_STORAGE_KEY, doc, store);
}

/** 자리 · 도구 · 최근 목록이 바뀔 때(다른 탭 포함). */
export function subscribeKit(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SETUP_STORAGE_KEY || event.key === RECENT_STORAGE_KEY) callback();
  };
  window.addEventListener(KIT_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(KIT_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}
