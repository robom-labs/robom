// 근력 탭 "최근 2개 빼기"(§64-3 · 21-W1): 최근 3일 동안 [따라 하기]로 고른 틀 id · 동작 id 만 이 기기 한 칸(robom:strength:recent:v1)에.
// 서버 · 주소에는 0. 3일 넘은 것은 지워요. 로그아웃하면 지워요(lib/auth/session PERSON_KEYS "robom:strength:").
// 같은 날 것은 빼고 넘겨요 — 오늘 다시 열어도 같은 목록. lib/kit 은 앞 2개만 봐요.
import type { KitPick, KitRecent } from "@/lib/kit";

export const STRENGTH_RECENT_KEY = "robom:strength:recent:v1";
/** 남기는 날 수(오늘 포함 · 이보다 오래된 것은 지움). */
export const RECENT_DAYS = 3;
const KEEP = 6;

type Store = Pick<Storage, "getItem" | "setItem">;
/** d = 그날 · t = 틀 id · p = 칸 · 동작 id. */
export type RecentEntry = { d: string; t: string; p: KitPick[] };

const dayNo = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
/** 오늘 기준 3일 안(오늘 · 어제 · 그제)인가. */
export const isFresh = (entry: Pick<RecentEntry, "d">, today: string) => {
  const age = dayNo(today) - dayNo(entry.d);
  return Number.isFinite(age) && age >= 0 && age < RECENT_DAYS;
};

const okPick = (pick: unknown): pick is KitPick => !!pick && typeof (pick as KitPick).slot === "string" && typeof (pick as KitPick).move === "string";

/** 저장 글 → 목록(틀린 값 · 3일 넘은 것은 버림 · 새것 먼저 그대로). */
export function parseRecent(raw: string | null | undefined, today: string): RecentEntry[] {
  let doc: unknown = null;
  try { doc = raw ? JSON.parse(raw) : null; } catch { doc = null; }
  const list = doc && typeof doc === "object" && Array.isArray((doc as { list?: unknown }).list) ? (doc as { list: unknown[] }).list : [];
  return list
    .filter((entry): entry is RecentEntry => !!entry && typeof (entry as RecentEntry).d === "string" && typeof (entry as RecentEntry).t === "string" && Array.isArray((entry as RecentEntry).p))
    .map((entry) => ({ d: entry.d, t: entry.t, p: entry.p.filter(okPick).map((pick) => ({ slot: pick.slot, move: pick.move })) }))
    .filter((entry) => isFresh(entry, today))
    .slice(0, KEEP);
}

/** lib/kit 에 넘기는 최근 목록: 오늘 것은 빼고(같은 날 = 같은 목록) 새것 먼저. */
export const recentFor = (entries: readonly RecentEntry[], today: string): KitRecent => entries.filter((entry) => entry.d !== today).map((entry) => entry.p);

/** [따라 하기]로 고른 목록을 남겨요(같은 날 · 같은 틀은 바꿔 씀 · 3일 넘은 것은 이때 지움). 남긴 글을 돌려줘요. */
export function rememberStrength(today: string, template: string, picks: readonly KitPick[], store: Store | null): string | null {
  if (!store || !picks.length) return null;
  const kept = parseRecent(store.getItem(STRENGTH_RECENT_KEY), today).filter((entry) => !(entry.d === today && entry.t === template));
  const raw = JSON.stringify({ v: 1, list: [{ d: today, t: template, p: picks.map((pick) => ({ slot: pick.slot, move: pick.move })) }, ...kept].slice(0, KEEP) });
  try { store.setItem(STRENGTH_RECENT_KEY, raw); return raw; } catch { return null; }
}

/** 3일 넘은 것만 지워요(남은 게 없으면 칸째 지움). */
export function pruneStrength(today: string, store: (Store & Pick<Storage, "removeItem">) | null) {
  if (!store) return;
  try {
    const raw = store.getItem(STRENGTH_RECENT_KEY);
    if (raw == null) return;
    const kept = parseRecent(raw, today);
    if (!kept.length) store.removeItem(STRENGTH_RECENT_KEY);
    else store.setItem(STRENGTH_RECENT_KEY, JSON.stringify({ v: 1, list: kept }));
  } catch { /* 저장 막힘 */ }
}
