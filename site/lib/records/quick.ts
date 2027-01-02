// 10초 적기(/log/new/): 거리 · 시간 → 페이스. 틀린 입력에는 오류 한 줄.
// 기기 저장(robom:log:v1): 손님도, 회원도 먼저 기기에 적어요(계정 저장은 서버 함수 log_run 이 준비되면 같이).
import { fail, ok, type Result } from "../tools-engine/result";
import type { ImportedRun, RunLite, WorkoutLite } from "./types";
import type { BlockResult } from "./upload";

export const QUICK_ERROR = {
  km: "거리를 숫자로 적어 주세요(예: 5 또는 5.2).",
  kmRange: "거리는 0.1km부터 300km까지 적을 수 있어요.",
  time: "시간을 분:초로 적어 주세요(예: 28:30 또는 1:02:30).",
  timeRange: "시간은 1분부터 24시간까지 적을 수 있어요.",
  fast: "1km에 2분보다 빨라요. 거리와 시간을 다시 봐 주세요.",
  slow: "1km에 30분보다 느려요. 거리와 시간을 다시 봐 주세요.",
  date: "오늘까지의 날짜만 적을 수 있어요.",
} as const;

/** "5" · "5.2" · "5,2" · "5km" → km. */
export function parseKm(text: string): number | null {
  const clean = text.trim().toLowerCase().replace(/\s|km|킬로미터|킬로|k$/g, "").replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,3})?$/.test(clean)) return null;
  return Number(clean);
}

/** "28:30" · "1:02:30" · "28"(분) · "28분 30초" · "1시간 2분" → 초. */
export function parseDuration(text: string): number | null {
  const clean = text.trim();
  if (clean === "") return null;
  if (/^\d{1,4}$/.test(clean)) return Number(clean) * 60;
  const colon = /^(?:(\d{1,2}):)?(\d{1,3}):(\d{1,2})$/.exec(clean);
  if (colon) {
    const [h, m, s] = [Number(colon[1] ?? 0), Number(colon[2]), Number(colon[3])];
    if (s >= 60 || (colon[1] !== undefined && m >= 60)) return null;
    return h * 3600 + m * 60 + s;
  }
  const words = /^(?:(\d{1,2})\s*시간)?\s*(?:(\d{1,3})\s*분)?\s*(?:(\d{1,2})\s*초)?$/.exec(clean);
  if (words && (words[1] || words[2] || words[3])) {
    const s = Number(words[3] ?? 0);
    if (s >= 60) return null;
    return Number(words[1] ?? 0) * 3600 + Number(words[2] ?? 0) * 60 + s;
  }
  return null;
}

export type QuickRun = { km: number; sec: number; paceSec: number; date: string; feel: 1 | 2 | 3 | 4 | 5 | null };

/** 적은 값 검사. feel 은 1(힘듦) ~ 5(가벼움), 안 고르면 null. */
export function quickRun(input: { km: string; time: string; date: string; today: string; feel?: number | null }): Result<QuickRun> {
  const km = parseKm(input.km);
  if (km === null) return fail(QUICK_ERROR.km);
  if (km < 0.1 || km > 300) return fail(QUICK_ERROR.kmRange);
  const sec = parseDuration(input.time);
  if (sec === null) return fail(QUICK_ERROR.time);
  if (sec < 60 || sec > 86_400) return fail(QUICK_ERROR.timeRange);
  const paceSec = sec / km;
  if (paceSec < 120) return fail(QUICK_ERROR.fast);
  if (paceSec > 1800) return fail(QUICK_ERROR.slow);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || input.date > input.today) return fail(QUICK_ERROR.date);
  const feel = input.feel === 1 || input.feel === 2 || input.feel === 3 || input.feel === 4 || input.feel === 5 ? input.feel : null;
  return ok({ km, sec, paceSec: Math.round(paceSec), date: input.date, feel });
}

// ── 기기 저장 ──

export const LOG_STORAGE_KEY = "robom:log:v1";
export const LOG_EVENT = "robom:log";
/** 기기에 두는 기록 수의 위(넘으면 가장 옛 것부터 지워요). */
export const LOG_KEEP = 2000;

/** 기록 종류(⑱-7). 없으면 달리기(옛 기록). */
export type RecordKind = "run" | "walk" | "strength";
/** 어디서 왔나(⑱-7): 손 · 로봄 타이머 · 워치(헬스 커넥트 · 스트라바) · 파일. */
export type RecordOrigin = "manual" | "timer" | "watch" | "file";

export type DeviceRun = RunLite & {
  /** 손으로 적음 · 파일 · 로봄 타이머 · 워치(⑱-7 더함) */
  from: "quick" | "gpx" | "tcx" | "fit" | "timer" | "watch";
  feel?: 1 | 2 | 3 | 4 | 5 | null;
  /** 파일에서 온 값(있을 때만) */
  hrAvg?: number | null;
  hrMax?: number | null;
  cadence?: number | null;
  elevGainM?: number | null;
  splits?: { sec: number; elev: number }[];
  /** 앱이 잰 오르막(m). 높이는 서버로 보내지 않아서 이 기기에만 있어요(계정 맞춤과 올리기에서 빠짐) */
  up?: number;
  /** 파일 지문(같은 파일 두 번 막기) */
  hash?: string;
  /** 적은 때(ms) */
  at: number;
  /** 계정에 올렸으면 서버 기록 id */
  serverId?: string;
  // ── ⑱-7 더함(모두 없어도 됨) ──
  kind?: RecordKind;
  origin?: RecordOrigin;
  /** [했어요]로 적은 계획 블록 id(Block.id) */
  blockId?: string;
  /** 시작 시각(ms) — 타이머 · 워치 겹침 보기 */
  startAt?: number;
  /** 처음부터 끝까지(초, 멈춘 시간 포함) */
  elapsedSec?: number;
  /** 트랙 바퀴(400m × N)로 적었으면 바퀴 수 */
  laps?: number;
  /** 끝난 느낌 한 번(⑱-2) */
  feeling?: "easy" | "right" | "hard";
  /** 근력: 동작 수 · 세트 수(분은 sec) */
  strength?: { moves: number; sets: number };
  /** 쉬지 않고 이어 달린 가장 긴 분(첫걸음 수준 계산) */
  nonstopMin?: number;
  /** 합치기: 묶지 않기로 한 상대 기록 id([따로 두기]) */
  keepApart?: string[];
  /** 합치기: [워치 거리로] 고름 */
  kmFrom?: "watch";
  /** "이 훈련 했어요?"를 이미 물었음 */
  matchAsked?: boolean;
  /** 파일에서 온 길 선([위도, 경도], 많아야 80점) — 기기에만, 공유 카드는 켰을 때만 그려요 */
  line?: [number, number][];
  /** 차례대로 진행으로 한 운동(블록마다 요약, from = timer) */
  workout?: WorkoutLite;
  /** 앱 블록 줄 하루(빌드 19 · kind "mixed"로 받음): 블록마다 계획 · 한 초 · 했는지. 계정에 block_results 로 올려요. */
  blockResults?: BlockResult[];
};

/** 옛 기록은 from 으로 출처를 정해요. */
export const originOf = (run: Pick<DeviceRun, "from" | "origin">): RecordOrigin => run.origin ?? (run.from === "quick" ? "manual" : run.from === "timer" ? "timer" : run.from === "watch" ? "watch" : "file");
/** 느낌(쉬움 · 알맞음 · 힘듦) → 서버 feel 눈금(1~5). 바꾸는 표는 여기 한 곳(총괄 12/12). */
export const FEELING_SCORE = { easy: 2, right: 3, hard: 4 } as const satisfies Record<NonNullable<DeviceRun["feeling"]>, 1 | 2 | 3 | 4 | 5>;
export const kindOf = (run: Pick<DeviceRun, "kind">): RecordKind => run.kind ?? "run";

type Store = Pick<Storage, "getItem" | "setItem">;
const isRun = (value: unknown): value is DeviceRun => {
  if (!value || typeof value !== "object") return false;
  const run = value as Record<string, unknown>;
  // ⑱-7: 종류(kind)가 적힌 새 기록은 거리 없이(0km)도 받아요(근력 · 거리 안 적은 걷기).
  const minKm = run.kind === "run" || run.kind === "walk" || run.kind === "strength" ? 0 : Number.MIN_VALUE;
  return typeof run.id === "string" && typeof run.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(run.date) && typeof run.km === "number" && run.km >= minKm && run.km <= 300 && typeof run.sec === "number" && run.sec >= 0 && run.sec <= 86_400 && (run.from === "quick" || run.from === "gpx" || run.from === "tcx" || run.from === "fit" || run.from === "timer" || run.from === "watch");
};

/** 저장된 글자 → 기록들(틀린 줄은 버려요). 새 것이 앞. */
export function parseLog(raw: string | null): DeviceRun[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    const list = data && typeof data === "object" && Array.isArray((data as { runs?: unknown }).runs) ? (data as { runs: unknown[] }).runs : [];
    return list.filter(isRun).sort((a, b) => (a.date === b.date ? b.at - a.at : a.date < b.date ? 1 : -1));
  } catch {
    return [];
  }
}

const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

export const readLog = (store: Store | null = browserStore()) => parseLog(store?.getItem(LOG_STORAGE_KEY) ?? null);

export function writeLog(runs: DeviceRun[], store: Store | null) {
  if (!store) return false;
  try {
    store.setItem(LOG_STORAGE_KEY, JSON.stringify({ v: 1, runs: runs.slice(0, LOG_KEEP) }));
    if (typeof window !== "undefined") window.dispatchEvent(new Event(LOG_EVENT));
    return true;
  } catch {
    return false; // 저장 공간이 없거나 막혀 있음
  }
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

/** 10초 적기 저장. 돌려주는 값: 저장된 기록(저장이 안 되면 null). */
export function addQuick(run: QuickRun, store: Store | null = browserStore(), now = Date.now()): DeviceRun | null {
  const saved: DeviceRun = { id: newId(), date: run.date, km: run.km, sec: run.sec, from: "quick", feel: run.feel, at: now };
  return writeLog([saved, ...readLog(store)], store) ? saved : null;
}

/** 파일 요약 저장. 같은 파일(지문)이 이미 있으면 그 기록을 돌려주고 다시 넣지 않아요. */
export function addImported(run: ImportedRun, hash: string, store: Store | null = browserStore(), now = Date.now()): { run: DeviceRun; duplicate: boolean } | null {
  const all = readLog(store);
  const same = all.find((item) => item.hash === hash);
  if (same) return { run: same, duplicate: true };
  const saved: DeviceRun = { id: newId(), date: run.date, km: run.km, sec: run.sec, from: run.source, hrAvg: run.hrAvg, hrMax: run.hrMax, cadence: run.cadence, elevGainM: run.elevGainM, splits: run.splits, hash, at: now };
  return writeLog([saved, ...all], store) ? { run: saved, duplicate: false } : null;
}

/** 기록 한 줄 넣기(수기 · 타이머 · 워치가 같이 씀). 저장이 안 되면 null. */
export function addRecord(run: Omit<DeviceRun, "id" | "at">, store: Store | null = browserStore(), now = Date.now()): DeviceRun | null {
  const saved: DeviceRun = { ...run, id: newId(), at: now };
  return writeLog([saved, ...readLog(store)], store) ? saved : null;
}

/** id 를 정해 둔 기록 여러 줄 넣기(앱에서 온 기록). 이미 있는 id 는 건너뛰어요. 돌려주는 값: 새로 넣은 id(저장이 안 되면 null). */
export function putRecords(runs: readonly DeviceRun[], store: Store | null = browserStore()): string[] | null {
  const all = readLog(store);
  const have = new Set(all.map((run) => run.id));
  const fresh: DeviceRun[] = [];
  for (const run of runs) {
    if (have.has(run.id)) continue;
    have.add(run.id);
    fresh.push(run);
  }
  if (!fresh.length) return [];
  return writeLog([...fresh, ...all], store) ? fresh.map((run) => run.id) : null;
}

/** 이미 있는 기록에 비어 있는 칸만 채우기(571). 「끝남」이 먼저 와서 적힌 기록에 뒤이어 온 앱 기록의 발걸음 · 시작 시각을 잇는다. 있는 값은 안 바꿔요. */
const FILL = ["startAt", "elapsedSec", "nonstopMin", "cadence", "blockResults"] as const;
export function fillRecords(runs: readonly DeviceRun[], store: Store | null = browserStore()): number {
  const came = new Map(runs.map((run) => [run.id, run]));
  let filled = 0;
  const next = readLog(store).map((own) => {
    const from = came.get(own.id);
    const add = from ? FILL.filter((key) => own[key] == null && from[key] != null) : [];
    if (!add.length) return own;
    filled += 1;
    return { ...own, ...Object.fromEntries(add.map((key) => [key, from![key]])) };
  });
  return filled && writeLog(next, store) ? filled : 0;
}

/** 기록 한 줄 고치기(id · 적은 때는 그대로). */
export function patchRun(id: string, patch: Partial<Omit<DeviceRun, "id" | "at">>, store: Store | null = browserStore()): DeviceRun | null {
  const all = readLog(store);
  const found = all.find((run) => run.id === id);
  if (!found) return null;
  const next: DeviceRun = { ...found, ...patch, id: found.id, at: found.at };
  return writeLog(all.map((run) => (run.id === id ? next : run)), store) ? next : null;
}

export function removeRun(id: string, store: Store | null = browserStore()) {
  const all = readLog(store);
  const next = all.filter((run) => run.id !== id);
  return next.length !== all.length && writeLog(next, store);
}

/** 계정에 올린 뒤 서버 id 를 적어 둬요(다시 올리지 않게). */
export function markSynced(id: string, serverId: string, store: Store | null = browserStore()) {
  const all = readLog(store);
  if (!all.some((run) => run.id === id)) return false;
  return writeLog(all.map((run) => (run.id === id ? { ...run, serverId } : run)), store);
}

/** 기기 기록이 바뀔 때 부르기(다른 탭 포함). 돌려주는 값 = 그만 듣기. */
export function subscribeLog(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === LOG_STORAGE_KEY) callback();
  };
  window.addEventListener(LOG_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(LOG_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}
