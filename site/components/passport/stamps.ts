// 러닝 여권 도장 사다리(MASTER_PLAN_V2 ⑱-2 · ⑱-9 · ⑱ 완주 날 · 판 Easy ③). 도장 자료는 여기 한 곳.
// 시간 도장(이어 달린 분)과 거리 도장(첫 3km · 첫 5K · 첫 10K)이 한 사다리, "여기까지"(this-far)는 사다리 옆 간 만큼 도장.
// 도장 id 는 완주 날(lib/fit/finish.ts STAMP_IDS: first-5k · first-10k · this-far)과 같다.
// 기록은 기기 안(localStorage) — 서버 없음. 다른 화면(완주 날 · 기록 · 앱 기록 받기)은 giveStamp() 한 줄로 도장을 찍는다.
import { STAMP_IDS } from "@/lib/fit/finish";

export type LadderStampId =
  | "first-walk"
  | "first-walkrun"
  | "run-5min"
  | "run-10min"
  | "run-20min"
  | "run-30min"
  | "first-3k"
  | typeof STAMP_IDS.first5k
  | typeof STAMP_IDS.first10k;
export type StampId = LadderStampId | typeof STAMP_IDS.thisFar;

export type LadderStamp = { id: LadderStampId; name: string; badge: string; kind: "time" | "km"; /** 이어 달린 분 · km 기준 */ at: number };

/** 아래 → 위. */
export const LADDER: readonly LadderStamp[] = [
  { id: "first-walk", name: "첫 걷기", badge: "1", kind: "time", at: 0 },
  { id: "first-walkrun", name: "첫 걷기·달리기", badge: "2", kind: "time", at: 1 },
  { id: "run-5min", name: "5분 이어 달리기", badge: "5", kind: "time", at: 5 },
  { id: "run-10min", name: "10분 이어 달리기", badge: "10", kind: "time", at: 10 },
  { id: "run-20min", name: "20분 이어 달리기", badge: "20", kind: "time", at: 20 },
  { id: "run-30min", name: "30분 이어 달리기", badge: "30", kind: "time", at: 30 },
  { id: "first-3k", name: "첫 3km", badge: "3k", kind: "km", at: 3 },
  { id: STAMP_IDS.first5k, name: "첫 5K", badge: "5K", kind: "km", at: 5 },
  { id: STAMP_IDS.first10k, name: "첫 10K", badge: "10K", kind: "km", at: 10 },
];

export const THIS_FAR = STAMP_IDS.thisFar;

export type Got = { day: string; km?: number };
export type Passport = {
  /** 사다리 도장: 처음 받은 날(다시 받아도 처음 날 그대로). */
  stamps: Partial<Record<LadderStampId, Got>>;
  /** 여기까지 도장: 간 만큼(몇 번이든, 최근 것이 뒤). */
  thisFar: { day: string; km: number; goalKm: number }[];
};

export const PASSPORT_KEY = "robom:passport:v1";
export const PASSPORT_EVENT = "robom:passport";
export const emptyPassport = (): Passport => ({ stamps: {}, thisFar: [] });

const isLadder = (id: string): id is LadderStampId => LADDER.some((stamp) => stamp.id === id);

export function readPassport(): Passport {
  try {
    const raw = JSON.parse(window.localStorage.getItem(PASSPORT_KEY) ?? "null") as Passport | null;
    if (!raw || typeof raw !== "object") return emptyPassport();
    const stamps = Object.fromEntries(Object.entries(raw.stamps ?? {}).filter(([id, got]) => isLadder(id) && typeof got?.day === "string")) as Passport["stamps"];
    const thisFar = Array.isArray(raw.thisFar) ? raw.thisFar.filter((item) => typeof item?.day === "string" && Number.isFinite(item.km)) : [];
    return { stamps, thisFar };
  } catch {
    return emptyPassport();
  }
}

function writePassport(next: Passport) {
  try { window.localStorage.setItem(PASSPORT_KEY, JSON.stringify(next)); } catch { /* 저장이 막힌 브라우저 */ }
  window.dispatchEvent(new Event(PASSPORT_EVENT));
}

/** 자료만(저장 없이): 도장 하나 더한 여권. 처음 받은 날은 바꾸지 않는다. */
export function withStamp(passport: Passport, id: StampId, day: string, km?: number, goalKm?: number): Passport {
  if (id === THIS_FAR) return { ...passport, thisFar: [...passport.thisFar, { day, km: km ?? 0, goalKm: goalKm ?? 0 }].slice(-20) };
  if (!isLadder(id) || passport.stamps[id]) return passport;
  return { ...passport, stamps: { ...passport.stamps, [id]: km == null ? { day } : { day, km } } };
}

/** 도장 찍기(기기에 저장 + 화면에 알림). 완주 날: giveStamp(result.stamp, today, result.km, goalKm). */
export function giveStamp(id: StampId, day: string, km?: number, goalKm?: number) {
  const before = readPassport();
  const after = withStamp(before, id, day, km, goalKm);
  if (after !== before) writePassport(after);
}

/** 한 기록 → 저절로 받는 도장(이어 달린 분 · 간 km). 걷기만 해도 첫 걷기. */
export function stampsFromRun(run: { day: string; walk?: boolean; runMin?: number; km?: number }): LadderStampId[] {
  const out: LadderStampId[] = [];
  const min = run.runMin ?? 0;
  if (run.walk || min > 0 || (run.km ?? 0) > 0) out.push("first-walk");
  if (min > 0) out.push("first-walkrun");
  for (const stamp of LADDER) {
    if (stamp.kind === "time" && stamp.at >= 5 && min >= stamp.at) out.push(stamp.id);
    if (stamp.kind === "km" && (run.km ?? 0) >= stamp.at - 0.05) out.push(stamp.id);
  }
  return out;
}

/** 여권 + 기록들 → 사다리 한 벌(받은 날 · 다음 칸). */
export function ladderOf(passport: Passport, runs: readonly { day: string; walk?: boolean; runMin?: number; km?: number }[] = []) {
  let all = passport;
  for (const run of [...runs].sort((a, b) => a.day.localeCompare(b.day))) for (const id of stampsFromRun(run)) all = withStamp(all, id, run.day, run.km);
  const got = all.stamps;
  const next = LADDER.find((stamp) => !got[stamp.id])?.id ?? null;
  return { got, next, count: LADDER.filter((stamp) => got[stamp.id]).length, thisFar: all.thisFar };
}
